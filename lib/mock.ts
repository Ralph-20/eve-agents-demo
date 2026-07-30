import type { EveEvent } from "@/lib/eve-events";

/**
 * Recorded event streams, played back when no model credential is configured.
 *
 * The site has to be explorable with nothing set up, so instead of an error or
 * an empty panel each capability plays a fixture shaped exactly like the real
 * NDJSON stream — same event types, same fields, same order — behind a visible
 * MOCK badge. Nothing here pretends a model ran. A live call that *fails* is
 * never mocked: that surfaces as an error box, because a demo that hides a real
 * failure is worse than one that shows it.
 */

export type MockFrame = {
  /** Delay before this event, so playback paces like a real stream. */
  readonly delayMs: number;
  readonly event: EveEvent;
};

/**
 * A session id shaped like a real one: eve issues `wrun_` plus a ULID (the
 * docs' `ses_...` example is not what the runtime actually emits — this is
 * copied from a live run). A mock should be recognisable from its badge, not
 * from a giveaway id format.
 */
export function mockSessionId(): string {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  let ulid = "";
  for (let i = 0; i < 26; i += 1) {
    ulid += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `wrun_${ulid}`;
}

/** Turn ids are per-session ordinals: the first turn of a session is `turn_0`. */
const MOCK_TURN_ID = "turn_0";

/** The model the fixtures claim to have used: the one `agent.ts` configures. */
export const MOCK_MODEL_ID = "anthropic/claude-haiku-4.5";

const at = (): string => new Date().toISOString();

function frame(delayMs: number, event: EveEvent): MockFrame {
  return { delayMs, event: { ...event, meta: { at: at() } } };
}

/**
 * Splits a reply into the deltas a real turn emits. Each `message.appended`
 * carries the delta plus the cumulative text, exactly as eve does, so the
 * rendering path is identical for mock and live runs.
 */
function textFrames(
  text: string,
  context: { turnId: string; stepIndex: number; sequence: number },
): MockFrame[] {
  const words = text.split(" ");
  const frames: MockFrame[] = [];
  let soFar = "";
  let sequence = context.sequence;

  // Three or four words per delta is roughly what a streaming reply looks like.
  for (let i = 0; i < words.length; i += 4) {
    const chunk = words.slice(i, i + 4).join(" ");
    const delta = soFar.length === 0 ? chunk : ` ${chunk}`;
    soFar += delta;
    sequence += 1;
    frames.push(
      frame(45, {
        type: "message.appended",
        data: {
          messageDelta: delta,
          messageSoFar: soFar,
          sequence,
          stepIndex: context.stepIndex,
          turnId: context.turnId,
        },
      }),
    );
  }

  frames.push(
    frame(60, {
      type: "message.completed",
      data: {
        finishReason: "stop",
        message: soFar,
        sequence: sequence + 1,
        stepIndex: context.stepIndex,
        turnId: context.turnId,
      },
    }),
  );

  return frames;
}

function openingFrames(
  message: string,
  turnId: string,
): MockFrame[] {
  return [
    frame(120, {
      type: "session.started",
      data: {
        runtime: {
          agentId: "eve-agents-demo",
          agentName: "eve-agents-demo",
          eveVersion: "0.27.13",
          modelId: MOCK_MODEL_ID,
        },
      },
    }),
    frame(40, {
      type: "turn.started",
      data: { sequence: 0, turnId },
    }),
    frame(30, {
      type: "message.received",
      data: {
        message,
        parts: [{ text: message, type: "text" }],
        sequence: 0,
        turnId,
      },
    }),
    frame(180, {
      type: "step.started",
      data: { sequence: 0, stepIndex: 0, turnId },
    }),
  ];
}

function closingFrames(
  turnId: string,
  options: { stepIndex: number; inputTokens: number; outputTokens: number },
): MockFrame[] {
  return [
    frame(40, {
      type: "step.completed",
      data: {
        finishReason: "stop",
        sequence: 0,
        stepIndex: options.stepIndex,
        turnId,
        usage: {
          inputTokens: options.inputTokens,
          outputTokens: options.outputTokens,
        },
      },
    }),
    frame(30, {
      type: "turn.completed",
      data: { sequence: 0, turnId },
    }),
    frame(30, {
      type: "session.waiting",
      data: {
        continuationToken: `eve:mock:${Math.random().toString(36).slice(2, 10)}`,
        wait: "next-user-message",
      },
    }),
  ];
}

/** Replies keyed by the preset that produced them, for capability 01. */
const DIRECTORY_REPLIES: Record<string, string> = {
  "What can you do?":
    "I'm the guide for this demo, and I'm an eve agent myself. I can explain how an eve agent is laid out on disk, what belongs in agent.ts versus instructions.md, and how eve turns a folder like tools/ or skills/ into a capability without any registration step. The other five tabs on this page point me at the same session with different presets, so you can watch me call a typed tool, park on a human approval, run code in a sandbox, or hand a question to a subagent.",
  "Walk me through how this demo site is built.":
    "This page is one project with two runtime services. The Next.js app you're reading is mounted alongside me by withEve() in next.config.ts, and I run from the agent/ directory in the same repository, so one pnpm dev boots both and one Vercel deploy ships both. Your browser talks to me at /eve/v1/* on this origin, and the events rendering on the right are the raw NDJSON from my session stream, not a summary of it.",
};

const LAYOUT_QUESTION = "How is an eve agent laid out on disk?";

/** The opening of `agent/skills/agent_layout.md`, which is what load_skill returns. */
const SKILL_OUTPUT_EXCERPT = `An eve agent is a directory. A file's location is what makes it a capability, and for most slots the filename is also the capability's name.

The two files a minimal agent needs:

- \`agent/instructions.md\` — the always-on system prompt.
- \`agent/agent.ts\` — runtime config: the model, limits, compaction. […]`;

const LAYOUT_REPLY =
  "An eve agent is a directory, and a file's location is what makes it a capability. agent/instructions.md is my always-on prompt and agent/agent.ts holds runtime config like the model and token limits. Capabilities sit beside them as folders: tools/ for typed functions, skills/ for procedures I load on demand, channels/ for how people reach me, sandbox/ for the isolated shell, subagents/ for specialists, schedules/ for recurring work. The filename is the capability's name, so there's no registry to update.";

/**
 * Capability 01's fixture. The layout preset takes the two-step path — the
 * model calls `load_skill` before answering — because that is what actually
 * happens against the live agent, and a fixture that skipped it would be
 * teaching the wrong shape.
 */
export function mockDirectoryRun(preset: string): MockFrame[] {
  const turnId = MOCK_TURN_ID;

  if (preset === LAYOUT_QUESTION) {
    return [
      ...openingFrames(preset, turnId),
      frame(420, {
        type: "actions.requested",
        data: {
          actions: [
            {
              callId: "call_mock_skill",
              kind: "load-skill",
              // The framework's `load_skill` tool takes one field, `skill`.
              input: { skill: "agent_layout" },
            },
          ],
          sequence: 0,
          stepIndex: 0,
          turnId,
        },
      }),
      frame(160, {
        type: "action.result",
        data: {
          result: {
            callId: "call_mock_skill",
            kind: "load-skill-result",
            name: "agent_layout",
            // `load_skill` returns the skill's markdown as a plain string.
            output: SKILL_OUTPUT_EXCERPT,
          },
          sequence: 0,
          status: "completed",
          stepIndex: 0,
          turnId,
        },
      }),
      frame(60, {
        type: "step.completed",
        data: {
          finishReason: "tool-calls",
          sequence: 6,
          stepIndex: 0,
          turnId,
          usage: { inputTokens: 1_180, outputTokens: 46 },
        },
      }),
      frame(240, {
        type: "step.started",
        data: { sequence: 7, stepIndex: 1, turnId },
      }),
      ...textFrames(LAYOUT_REPLY, { turnId, stepIndex: 1, sequence: 8 }),
      ...closingFrames(turnId, {
        stepIndex: 1,
        inputTokens: 1_940,
        outputTokens: 132,
      }),
    ];
  }

  const reply = DIRECTORY_REPLIES[preset] ?? DIRECTORY_REPLIES["What can you do?"];

  return [
    ...openingFrames(preset, turnId),
    ...textFrames(reply, { turnId, stepIndex: 0, sequence: 4 }),
    ...closingFrames(turnId, {
      stepIndex: 0,
      inputTokens: 1_090,
      outputTokens: 118,
    }),
  ];
}
