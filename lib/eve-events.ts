/**
 * The wire vocabulary of an eve session stream, and a pure projection from a
 * list of those events into the state the workspace panels render.
 *
 * These types mirror eve's own protocol (`HandleMessageStreamEvent` in
 * `eve/client`) narrowed to the fields this site displays. They are declared
 * here rather than imported so the browser bundle carries no runtime dependency
 * on the client SDK, and so the event inspector can render an event type this
 * build has never heard of instead of dropping it.
 */

export type EveEventType =
  | "session.started"
  | "turn.started"
  | "message.received"
  | "step.started"
  | "actions.requested"
  | "action.result"
  | "input.requested"
  | "subagent.called"
  | "subagent.started"
  | "subagent.event"
  | "subagent.completed"
  | "reasoning.appended"
  | "reasoning.completed"
  | "message.appended"
  | "message.completed"
  | "result.completed"
  | "compaction.requested"
  | "compaction.completed"
  | "authorization.required"
  | "authorization.completed"
  | "step.completed"
  | "step.failed"
  | "turn.completed"
  | "turn.failed"
  | "turn.cancelled"
  | "session.waiting"
  | "session.failed"
  | "session.completed";

export type EveEvent = {
  /** Typed for the events we render; a string so an unknown type still lists. */
  readonly type: EveEventType | (string & {});
  readonly data?: Record<string, unknown>;
  /** Stamped by the runtime when the event was written to the durable stream. */
  readonly meta?: { readonly at?: string };
};

/** A tool call, load_skill, or subagent dispatch the model asked for. */
export type ActionRequest = {
  readonly callId: string;
  readonly kind: "tool-call" | "load-skill" | "subagent-call" | "remote-agent-call";
  readonly input: Record<string, unknown>;
  readonly toolName?: string;
  readonly subagentName?: string;
  readonly name?: string;
};

export type ActionResultStatus = "completed" | "failed" | "rejected";

/** One request for a human decision: an approval gate or an `ask_question`. */
export type InputRequest = {
  readonly requestId: string;
  readonly prompt: string;
  readonly display?: "confirmation" | "select" | "text";
  readonly options?: ReadonlyArray<{
    readonly id: string;
    readonly label: string;
    readonly description?: string;
    readonly style?: "default" | "primary" | "danger";
  }>;
  readonly action?: {
    readonly callId: string;
    readonly toolName: string;
    readonly input: Record<string, unknown>;
  };
};

/** An action paired with its result, in the order the model asked for it. */
export type ActionRecord = {
  readonly request: ActionRequest;
  status: ActionResultStatus | "pending";
  output?: unknown;
  error?: { readonly code: string; readonly message: string };
  stepIndex?: number;
};

export type SubagentRecord = {
  readonly callId: string;
  readonly name: string;
  childSessionId?: string;
  output?: string;
  status: "running" | "completed";
  /** Child-session events forwarded on the parent stream as `subagent.event`. */
  childEvents: EveEvent[];
};

export type RunProjection = {
  /** From `session.started`; `dynamic:<id>` for dynamic-model agents. */
  readonly modelId: string | null;
  readonly turnId: string | null;
  /** One `step.started` per model call in the turn. */
  readonly stepCount: number;
  /** Assistant prose, completed blocks plus whatever is still streaming. */
  readonly assistantText: string;
  readonly isStreamingText: boolean;
  readonly actions: readonly ActionRecord[];
  readonly subagents: readonly SubagentRecord[];
  /** Requests still awaiting a human answer. */
  readonly pendingInput: readonly InputRequest[];
  readonly continuationToken: string | null;
  /** Set only by a real failure: `turn.failed`, `step.failed`, `session.failed`. */
  readonly failure: { readonly code: string; readonly message: string } | null;
  readonly usage: { inputTokens: number; outputTokens: number } | null;
  /** True once the session parked, completed, or failed. */
  readonly settled: boolean;
  readonly waiting: boolean;
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

/** Events after which the client can stop reading: the turn is over. */
export function isTurnBoundary(event: EveEvent): boolean {
  return (
    event.type === "session.waiting" ||
    event.type === "session.completed" ||
    event.type === "session.failed"
  );
}

/**
 * Folds a session's events into render state.
 *
 * Pure and re-runnable over the whole list: the same events in the same order
 * always produce the same projection, which is what makes capability 04's
 * detach-and-re-attach safe to render — re-attaching appends events and the
 * projection is simply recomputed.
 */
export function projectRun(events: readonly EveEvent[]): RunProjection {
  let modelId: string | null = null;
  let turnId: string | null = null;
  let stepCount = 0;
  let continuationToken: string | null = null;
  let failure: RunProjection["failure"] = null;
  let inputTokenTotal = 0;
  let outputTokenTotal = 0;
  let settled = false;
  let waiting = false;

  // Assistant prose arrives as deltas carrying the cumulative text for the
  // current block, and a turn can produce several blocks (narration before a
  // tool call, then the real answer). `open` holds the block still streaming.
  const completedBlocks: string[] = [];
  let open: string | null = null;

  const actions: ActionRecord[] = [];
  const byCallId = new Map<string, ActionRecord>();
  const subagents: SubagentRecord[] = [];
  const subagentByCallId = new Map<string, SubagentRecord>();
  const pendingInput = new Map<string, InputRequest>();

  for (const event of events) {
    const data = asRecord(event.data);

    switch (event.type) {
      case "session.started": {
        const runtime = asRecord(data.runtime);
        modelId = asString(runtime.modelId) ?? modelId;
        break;
      }
      case "turn.started": {
        turnId = asString(data.turnId) ?? turnId;
        break;
      }
      case "step.started": {
        stepCount += 1;
        break;
      }
      case "actions.requested": {
        const requested = Array.isArray(data.actions) ? data.actions : [];
        for (const raw of requested) {
          const action = asRecord(raw);
          const callId = asString(action.callId);
          if (!callId || byCallId.has(callId)) continue;
          const record: ActionRecord = {
            request: {
              callId,
              kind: (asString(action.kind) ??
                "tool-call") as ActionRequest["kind"],
              input: asRecord(action.input),
              toolName: asString(action.toolName),
              subagentName: asString(action.subagentName),
              name: asString(action.name),
            },
            status: "pending",
            stepIndex:
              typeof data.stepIndex === "number" ? data.stepIndex : undefined,
          };
          actions.push(record);
          byCallId.set(callId, record);
        }
        break;
      }
      case "action.result": {
        const result = asRecord(data.result);
        const callId = asString(result.callId);
        const record = callId ? byCallId.get(callId) : undefined;
        if (record) {
          record.status = (asString(data.status) ??
            "completed") as ActionResultStatus;
          record.output = result.output;
          const error = asRecord(data.error);
          if (asString(error.message)) {
            record.error = {
              code: asString(error.code) ?? "UNKNOWN",
              message: asString(error.message) ?? "",
            };
          }
        }
        // A result for a gated call — approved or denied — is what resolves its
        // input request. eve does not emit a separate "answered" event, so the
        // result is the signal that the approval buttons should go away.
        if (callId) {
          for (const [requestId, request] of pendingInput) {
            if (request.action?.callId === callId) pendingInput.delete(requestId);
          }
        }
        break;
      }
      case "input.requested": {
        const requests = Array.isArray(data.requests) ? data.requests : [];
        for (const raw of requests) {
          const request = asRecord(raw);
          const requestId = asString(request.requestId);
          if (!requestId) continue;
          pendingInput.set(requestId, request as unknown as InputRequest);
        }
        break;
      }
      case "subagent.called": {
        const callId = asString(data.callId);
        if (!callId) break;
        const existing = subagentByCallId.get(callId);
        const name =
          asString(data.name) ?? asString(data.toolName) ?? "subagent";
        if (existing) {
          existing.childSessionId =
            asString(data.childSessionId) ?? existing.childSessionId;
          break;
        }
        const record: SubagentRecord = {
          callId,
          name,
          childSessionId: asString(data.childSessionId),
          status: "running",
          childEvents: [],
        };
        subagents.push(record);
        subagentByCallId.set(callId, record);
        break;
      }
      case "subagent.started": {
        const callId = asString(data.callId);
        if (!callId || subagentByCallId.has(callId)) break;
        const record: SubagentRecord = {
          callId,
          name: asString(data.subagentName) ?? "subagent",
          status: "running",
          childEvents: [],
        };
        subagents.push(record);
        subagentByCallId.set(callId, record);
        break;
      }
      case "subagent.event": {
        const callId = asString(data.callId);
        const child = callId ? subagentByCallId.get(callId) : undefined;
        const childEvent = data.event as EveEvent | undefined;
        if (child && childEvent) child.childEvents.push(childEvent);
        break;
      }
      case "subagent.completed": {
        const callId = asString(data.callId);
        const child = callId ? subagentByCallId.get(callId) : undefined;
        if (child) {
          child.status = "completed";
          child.output = asString(data.output);
        }
        break;
      }
      case "message.appended": {
        open = asString(data.messageSoFar) ?? open;
        break;
      }
      case "message.completed": {
        const text = asString(data.message) ?? open;
        if (text && text.trim().length > 0) completedBlocks.push(text);
        open = null;
        break;
      }
      case "step.completed": {
        // Usage is reported per step, so a multi-step turn's totals are a sum.
        const stepUsage = asRecord(data.usage);
        if (typeof stepUsage.inputTokens === "number") {
          inputTokenTotal += stepUsage.inputTokens;
        }
        if (typeof stepUsage.outputTokens === "number") {
          outputTokenTotal += stepUsage.outputTokens;
        }
        break;
      }
      case "step.failed":
      case "turn.failed":
      case "session.failed": {
        failure = {
          code: asString(data.code) ?? "UNKNOWN",
          message: asString(data.message) ?? "The turn failed.",
        };
        if (event.type !== "step.failed") settled = true;
        break;
      }
      case "session.waiting": {
        continuationToken = asString(data.continuationToken) ?? continuationToken;
        settled = true;
        waiting = true;
        break;
      }
      case "session.completed": {
        settled = true;
        break;
      }
      default:
        break;
    }
  }

  const blocks = open === null ? completedBlocks : [...completedBlocks, open];

  return {
    modelId,
    turnId,
    stepCount,
    assistantText: blocks.join("\n\n"),
    isStreamingText: open !== null,
    actions,
    subagents,
    pendingInput: [...pendingInput.values()],
    continuationToken,
    failure,
    usage:
      inputTokenTotal > 0 || outputTokenTotal > 0
        ? { inputTokens: inputTokenTotal, outputTokens: outputTokenTotal }
        : null,
    settled,
    waiting,
  };
}

/** Tone for an event type in the inspector, matching the site's semantics. */
export function eventTone(
  type: string,
): "default" | "success" | "blue" | "amber" | "danger" {
  if (type.endsWith(".failed")) return "danger";
  if (type === "input.requested" || type === "session.waiting") return "amber";
  if (type === "turn.cancelled") return "amber";
  if (type.endsWith(".completed")) return "success";
  if (type === "message.appended" || type === "reasoning.appended") return "blue";
  if (type === "actions.requested" || type === "action.result") return "blue";
  return "default";
}

/** A one-line summary of an event, for the inspector's collapsed rows. */
export function eventSummary(event: EveEvent): string | null {
  const data = asRecord(event.data);

  switch (event.type) {
    case "session.started": {
      const runtime = asRecord(data.runtime);
      return asString(runtime.modelId) ?? null;
    }
    case "step.started":
    case "step.completed":
      return typeof data.stepIndex === "number" ? `step ${data.stepIndex}` : null;
    case "message.appended": {
      const delta = asString(data.messageDelta) ?? "";
      return `+${delta.length} chars`;
    }
    case "message.completed":
      return asString(data.finishReason) ?? null;
    case "actions.requested": {
      const requested = Array.isArray(data.actions) ? data.actions : [];
      const names = requested.map((raw) => {
        const action = asRecord(raw);
        return (
          asString(action.toolName) ??
          asString(action.subagentName) ??
          asString(action.kind) ??
          "action"
        );
      });
      return names.join(", ") || null;
    }
    case "action.result":
      return asString(data.status) ?? null;
    case "input.requested": {
      const requests = Array.isArray(data.requests) ? data.requests : [];
      return `${requests.length} pending`;
    }
    case "subagent.called":
      return asString(data.name) ?? asString(data.toolName) ?? null;
    case "subagent.completed":
      return asString(data.subagentName) ?? null;
    case "session.waiting":
      return asString(data.wait) ?? null;
    case "step.failed":
    case "turn.failed":
    case "session.failed":
      return asString(data.code) ?? null;
    default:
      return null;
  }
}
