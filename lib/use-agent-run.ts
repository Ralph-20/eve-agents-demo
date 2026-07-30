"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  RateLimitError,
  sendFollowUp,
  startSession,
  streamSession,
  type InputResponsePayload,
} from "@/lib/eve-client";
import type { EveEvent } from "@/lib/eve-events";
import { isTurnBoundary, projectRun } from "@/lib/eve-events";
import { mockSessionId, type MockFrame } from "@/lib/mock";

/**
 * Runs one turn against the embedded agent and exposes the raw event stream.
 *
 * Live and mock runs go through the same reducer and the same rendering path:
 * mock playback appends the same event objects to the same list, so the panels
 * cannot accidentally tell the two apart, and a fixture that drifts from the
 * real event shape shows up immediately as a broken panel.
 *
 * The cursor (`consumed`) is the load-bearing piece. It is an absolute event
 * count, and the stream route takes it as `startIndex`, which is how capability
 * 04 can drop a connection mid-turn and re-attach without missing or
 * double-rendering a single event.
 */

export type AgentRunStatus =
  | "idle"
  | "starting"
  | "streaming"
  | "detached"
  | "waiting"
  | "failed";

export type AgentRun = {
  readonly status: AgentRunStatus;
  readonly events: readonly EveEvent[];
  readonly sessionId: string | null;
  readonly isMock: boolean;
  /** A transport or channel error, not a model refusal. */
  readonly error: string | null;
  readonly rateLimitedFor: number | null;
  /** Time from pressing the button to the first event landing. */
  readonly ttfeMs: number | null;
  readonly totalMs: number | null;
  /** How many times this run attached to the stream. 1 unless re-attached. */
  readonly attachCount: number;
  /** Events already rendered — the stream cursor. */
  readonly consumed: number;
  /** Cursor position the most recent re-attach resumed from. */
  readonly resumedFrom: number | null;
  /** Events re-read from index 0 by the last replay, if one was run. */
  readonly replayedEvents: number | null;
  readonly startedAt: number | null;
};

const IDLE: AgentRun = {
  status: "idle",
  events: [],
  sessionId: null,
  isMock: false,
  error: null,
  rateLimitedFor: null,
  ttfeMs: null,
  totalMs: null,
  attachCount: 0,
  consumed: 0,
  resumedFrom: null,
  replayedEvents: null,
  startedAt: null,
};

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

/**
 * Produces the fixture frames for a preset.
 *
 * `decision` is set when the caller is answering a parked request, so a
 * capability with an approval gate can return a different continuation for
 * approve than for deny — the same branch the live agent would take.
 */
export type MockFrameSource = (
  preset: string,
  decision?: { readonly optionId?: string },
) => MockFrame[];

export function useAgentRun(options: {
  /** False when no model credential is configured: play the fixture instead. */
  readonly live: boolean;
  readonly mockFrames: MockFrameSource;
}) {
  const { live, mockFrames } = options;

  const [run, setRun] = useState<AgentRun>(IDLE);

  // `respond` needs the newest events to read the continuation token the
  // session parked with, without taking a dependency on the events themselves.
  const runEventsRef = useRef<readonly EveEvent[]>(run.events);
  runEventsRef.current = run.events;

  // Mirrors of state the async loops need without re-subscribing.
  const abortRef = useRef<AbortController | null>(null);
  const consumedRef = useRef(0);
  const sessionRef = useRef<{
    sessionId: string;
    continuationToken: string;
  } | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const mockRef = useRef<{
    preset: string;
    frames: MockFrame[];
    index: number;
  } | null>(null);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  const append = useCallback((event: EveEvent) => {
    consumedRef.current += 1;
    const now = Date.now();
    setRun((prev) => {
      const settled = isTurnBoundary(event);
      return {
        ...prev,
        events: [...prev.events, event],
        consumed: consumedRef.current,
        ttfeMs:
          prev.ttfeMs ??
          (startedAtRef.current === null ? null : now - startedAtRef.current),
        totalMs:
          settled && startedAtRef.current !== null
            ? now - startedAtRef.current
            : prev.totalMs,
        status: settled ? "waiting" : "streaming",
      };
    });
  }, []);

  /** Plays fixture frames from the current index, so a detach can resume. */
  const playMock = useCallback(
    async (signal: AbortSignal) => {
      const state = mockRef.current;
      if (!state) return;

      while (state.index < state.frames.length) {
        const next = state.frames[state.index];
        await sleep(next.delayMs, signal);
        if (signal.aborted) return;
        state.index += 1;
        append(next.event);
      }
    },
    [append],
  );

  const attach = useCallback(
    async (sessionId: string, signal: AbortSignal) => {
      setRun((prev) => ({
        ...prev,
        status: "streaming",
        attachCount: prev.attachCount + 1,
      }));

      const { reachedBoundary } = await streamSession(sessionId, {
        startIndex: consumedRef.current,
        onEvent: append,
        signal,
      });

      // An abort is the caller detaching on purpose; the server keeps going.
      if (!reachedBoundary && !signal.aborted) {
        setRun((prev) =>
          prev.status === "streaming" ? { ...prev, status: "detached" } : prev,
        );
      }
    },
    [append],
  );

  const fail = useCallback((cause: unknown) => {
    if (cause instanceof RateLimitError) {
      setRun((prev) => ({
        ...prev,
        status: "failed",
        rateLimitedFor: cause.retryAfterSeconds,
        error: cause.message,
      }));
      return;
    }
    if (cause instanceof DOMException && cause.name === "AbortError") return;
    setRun((prev) => ({
      ...prev,
      status: "failed",
      error: cause instanceof Error ? cause.message : String(cause),
    }));
  }, []);

  /** Starts a fresh session for `preset`. Never reuses a previous session. */
  const start = useCallback(
    async (preset: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      consumedRef.current = 0;
      sessionRef.current = null;
      startedAtRef.current = Date.now();
      mockRef.current = null;

      setRun({
        ...IDLE,
        status: "starting",
        isMock: !live,
        startedAt: startedAtRef.current,
      });

      try {
        if (!live) {
          mockRef.current = { preset, frames: mockFrames(preset), index: 0 };
          const sessionId = mockSessionId();
          sessionRef.current = { sessionId, continuationToken: "eve:mock" };
          setRun((prev) => ({
            ...prev,
            sessionId,
            status: "streaming",
            attachCount: 1,
          }));
          await playMock(controller.signal);
          return;
        }

        const handle = await startSession(preset, controller.signal);
        sessionRef.current = handle;
        setRun((prev) => ({ ...prev, sessionId: handle.sessionId }));
        await attach(handle.sessionId, controller.signal);
      } catch (cause) {
        fail(cause);
      }
    },
    [attach, fail, live, mockFrames, playMock],
  );

  /** Answers a pending approval or question on the same durable session. */
  const respond = useCallback(
    async (responses: readonly InputResponsePayload[]) => {
      const session = sessionRef.current;
      if (!session) return;

      const controller = new AbortController();
      abortRef.current = controller;

      setRun((prev) => ({ ...prev, status: "streaming", error: null }));

      try {
        const mock = mockRef.current;
        if (mock) {
          // Swap in the continuation for this decision and play it from the
          // start, the way the live agent takes a different branch on deny.
          mock.frames = mockFrames(mock.preset, {
            optionId: responses[0]?.optionId,
          });
          mock.index = 0;
          await playMock(controller.signal);
          return;
        }

        // The token the session parked with, not the one it was created with.
        const latest = projectRun(runEventsRef.current);
        await sendFollowUp(
          session.sessionId,
          {
            continuationToken:
              latest.continuationToken ?? session.continuationToken,
            inputResponses: responses,
          },
          controller.signal,
        );
        // Same session, same cursor: the resumed turn streams onto the session
        // we were already reading, so re-attaching picks it up from where the
        // park left off.
        await attach(session.sessionId, controller.signal);
      } catch (cause) {
        fail(cause);
      }
    },
    [attach, fail, mockFrames, playMock],
  );

  /** Drops the client's stream. The turn keeps running on the server. */
  const detach = useCallback(() => {
    abortRef.current?.abort();
    setRun((prev) =>
      prev.status === "streaming" || prev.status === "starting"
        ? { ...prev, status: "detached" }
        : prev,
    );
  }, []);

  /** Re-attaches at the cursor, so no event is missed or rendered twice. */
  const reattach = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setRun((prev) => ({ ...prev, resumedFrom: consumedRef.current }));

    try {
      if (mockRef.current) {
        setRun((prev) => ({
          ...prev,
          status: "streaming",
          attachCount: prev.attachCount + 1,
        }));
        await playMock(controller.signal);
        return;
      }
      await attach(session.sessionId, controller.signal);
    } catch (cause) {
      fail(cause);
    }
  }, [attach, fail, playMock]);

  /**
   * Re-reads the session's stream from index 0 and counts what comes back,
   * without touching what is already rendered.
   *
   * This is the durability claim made checkable: the stream is a recorded log,
   * not a live-only feed, so a consumer that kept nothing but the session id can
   * rewind to the beginning and get every event again.
   */
  const replayFromStart = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;

    const mock = mockRef.current;
    if (mock) {
      setRun((prev) => ({ ...prev, replayedEvents: prev.consumed }));
      return;
    }

    try {
      let replayed = 0;
      await streamSession(session.sessionId, {
        startIndex: 0,
        onEvent: () => {
          replayed += 1;
        },
      });
      setRun((prev) => ({ ...prev, replayedEvents: replayed }));
    } catch (cause) {
      fail(cause);
    }
  }, [fail]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    consumedRef.current = 0;
    sessionRef.current = null;
    startedAtRef.current = null;
    mockRef.current = null;
    setRun(IDLE);
  }, []);

  return { run, start, respond, detach, reattach, replayFromStart, reset };
}

/** Ticks while `since` is set, for a live elapsed readout. */
export function useElapsed(since: number | null): number {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (since === null) {
      setElapsed(0);
      return;
    }
    setElapsed(Date.now() - since);
    const timer = setInterval(() => setElapsed(Date.now() - since), 250);
    return () => clearInterval(timer);
  }, [since]);

  return elapsed;
}
