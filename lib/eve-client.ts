import type { EveEvent } from "@/lib/eve-events";
import { isTurnBoundary } from "@/lib/eve-events";

/**
 * The browser half of the eve channel: start a session, send a follow-up, read
 * the NDJSON event stream.
 *
 * `withEve()` mounts these routes on this origin, so there is no host to
 * configure. `useEveAgent()` from `eve/react` wraps the same routes with a
 * message-shaped reducer; this site talks to them directly because the raw event
 * stream *is* the thing being demonstrated, and because capability 04 needs
 * explicit control over the stream cursor.
 */

const BASE = "/eve/v1";

/** The rate limit in `proxy.ts` answering, not the agent failing. */
export class RateLimitError extends Error {
  readonly retryAfterSeconds: number;

  constructor(message: string, retryAfterSeconds: number) {
    super(message);
    this.name = "RateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export type SessionHandle = {
  readonly sessionId: string;
  readonly continuationToken: string;
};

export type InputResponsePayload = {
  readonly requestId: string;
  readonly optionId?: string;
  readonly text?: string;
};

async function readError(response: Response): Promise<string> {
  const payload = (await response.json().catch(() => null)) as {
    error?: string;
    message?: string;
  } | null;
  return (
    payload?.error ??
    payload?.message ??
    `${response.status} ${response.statusText}`.trim()
  );
}

async function postJson(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const response = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  if (response.status === 429) {
    throw new RateLimitError(
      await readError(response),
      Number(response.headers.get("retry-after") ?? 60),
    );
  }

  if (!response.ok) throw new Error(await readError(response));

  return (await response.json()) as Record<string, unknown>;
}

function toHandle(payload: Record<string, unknown>): SessionHandle {
  const sessionId = payload.sessionId;
  const continuationToken = payload.continuationToken;
  if (typeof sessionId !== "string" || typeof continuationToken !== "string") {
    throw new Error("The agent did not return a session handle.");
  }
  return { sessionId, continuationToken };
}

/** POST /eve/v1/session — opens a fresh durable session and dispatches a turn. */
export async function startSession(
  message: string,
  signal?: AbortSignal,
): Promise<SessionHandle> {
  return toHandle(await postJson("/session", { message }, signal));
}

/**
 * POST /eve/v1/session/:id — continues the same durable session.
 *
 * A follow-up carries the *current* continuation token; a stale one is
 * rejected. An `inputResponses` array answers a pending approval or question.
 *
 * Unlike session creation, this route answers `{ ok, sessionId }` with **no
 * continuation token** — the token for the next turn arrives on the new
 * `session.waiting` event instead. It also reports a `sessionId` that is not the
 * one you posted to, and the durable stream that carries the resumed turn is
 * still the original session's. So this returns nothing: keep the session id you
 * already had and keep reading from your cursor.
 */
export async function sendFollowUp(
  sessionId: string,
  body: {
    continuationToken: string;
    message?: string;
    inputResponses?: readonly InputResponsePayload[];
  },
  signal?: AbortSignal,
): Promise<void> {
  await postJson(`/session/${sessionId}`, body, signal);
}

/** POST /eve/v1/session/:id/cancel — the only real cancel; `stop()` is local. */
export async function cancelTurn(
  sessionId: string,
  turnId?: string,
): Promise<void> {
  await postJson(`/session/${sessionId}/cancel`, turnId ? { turnId } : {});
}

/**
 * GET /eve/v1/session/:id/stream — reads NDJSON events from `startIndex` on.
 *
 * `startIndex` is an absolute event count, which is what makes reconnecting
 * exact rather than approximate: pass the number of events already rendered and
 * the stream resumes at the next one, so nothing is missed and nothing arrives
 * twice. (Events carry only `meta.at`, no id, so the cursor is the de-dupe
 * mechanism — there is nothing to compare ids on.)
 *
 * Stops at a turn boundary, or when `signal` aborts — an abort is the caller
 * detaching, not an error, and the server keeps finishing the turn.
 */
export async function streamSession(
  sessionId: string,
  options: {
    startIndex: number;
    onEvent: (event: EveEvent) => void;
    signal?: AbortSignal;
  },
): Promise<{ consumed: number; reachedBoundary: boolean }> {
  const { startIndex, onEvent, signal } = options;

  const response = await fetch(
    `${BASE}/session/${sessionId}/stream?startIndex=${startIndex}`,
    { signal, headers: { accept: "application/x-ndjson" } },
  );

  if (!response.ok || !response.body) {
    throw new Error(await readError(response));
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let consumed = 0;
  let reachedBoundary = false;

  const handle = (line: string): void => {
    const trimmed = line.trim();
    if (trimmed.length === 0) return;
    let event: EveEvent;
    try {
      event = JSON.parse(trimmed) as EveEvent;
    } catch {
      // A partial final line on an aborted read is not worth failing over.
      return;
    }
    consumed += 1;
    onEvent(event);
    if (isTurnBoundary(event)) reachedBoundary = true;
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        handle(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
      }

      // The stream stays open after a boundary so a follow-up turn can keep
      // streaming; a one-shot run has what it needs and lets go here.
      if (reachedBoundary) break;
    }
    if (!reachedBoundary) handle(buffer);
  } finally {
    await reader.cancel().catch(() => {});
  }

  return { consumed, reachedBoundary };
}
