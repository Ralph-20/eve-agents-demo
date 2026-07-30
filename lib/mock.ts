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

/**
 * Capability 03's fixture, in two phases.
 *
 * Phase one ends parked: `actions.requested` for the gated tool, then
 * `input.requested`, then `session.waiting`. Nothing after that exists until a
 * person answers — which is the entire point, so the fixture stops there rather
 * than pretending to hold something open.
 *
 * Phase two is chosen by the decision, because approve and deny are genuinely
 * different paths: one runs `execute` and reports the result, the other never
 * runs it and the agent has to acknowledge being refused.
 */
const APPROVAL_PRESETS = {
  "Publish a release note titled “Six capabilities, one folder” with the body: The demo walks through the agent directory, typed tools, human approvals, durable sessions, the sandbox, and subagents.": {
    toolName: "publish_release_note",
    input: {
      title: "Six capabilities, one folder",
      body: "The demo walks through the agent directory, typed tools, human approvals, durable sessions, the sandbox, and subagents.",
    },
    prompt: "Approve tool call: publish_release_note",
    approvedOutput: {
      simulated: true,
      published: false,
      note: "No release note left this process. This tool exists to show what a human approval gates, so report it as a stand-in action rather than a real publish.",
      releaseNote: {
        title: "Six capabilities, one folder",
        body: "The demo walks through the agent directory, typed tools, human approvals, durable sessions, the sandbox, and subagents.",
      },
    },
    approvedReply:
      "Approved, so the tool ran and returned the note it recorded. Worth being precise about what happened: this is a stand-in action for the demo — its own output says published is false and nothing was sent anywhere. What was real is the gate. Until you pressed Approve, the call had not run.",
    deniedReply:
      "Denied, so publish_release_note never ran — the call was stopped before execute, not rolled back afterwards. I'll leave the release note unpublished. Tell me what you'd rather I do instead.",
  },
  "Delete staging record staging_demo_0042.": {
    toolName: "delete_staging_record",
    input: { recordId: "staging_demo_0042" },
    prompt: "Approve tool call: delete_staging_record",
    approvedOutput: {
      simulated: true,
      deleted: false,
      note: "Nothing was deleted. This tool exists to show a destructive action sitting behind a human approval, so report it as a stand-in rather than a real deletion.",
      recordId: "staging_demo_0042",
    },
    approvedReply:
      "Approved, and the tool ran against staging_demo_0042. To be accurate about it: nothing was actually deleted — the tool reports deleted as false, because this is a stand-in for a destructive action rather than the real thing. The approval gate in front of it is the real part.",
    deniedReply:
      "Denied, so delete_staging_record never ran and staging_demo_0042 is untouched. A denial stops the call before execute rather than undoing it afterwards, which is the safer half of that distinction.",
  },
} as const;

type ApprovalPreset = keyof typeof APPROVAL_PRESETS;

const DEFAULT_APPROVAL_PRESET: ApprovalPreset =

  "Publish a release note titled “Six capabilities, one folder” with the body: The demo walks through the agent directory, typed tools, human approvals, durable sessions, the sandbox, and subagents.";

const APPROVAL_CALL_ID = "call_mock_gated";
const APPROVAL_REQUEST_ID = "req_mock_approval";

export function mockApprovalsRun(
  preset: string,
  decision?: { readonly optionId?: string },
): MockFrame[] {
  const turnId = MOCK_TURN_ID;
  const config =
    APPROVAL_PRESETS[preset as ApprovalPreset] ??
    APPROVAL_PRESETS[DEFAULT_APPROVAL_PRESET];

  if (decision === undefined) {
    return [
      ...openingFrames(preset, turnId),
      frame(460, {
        type: "actions.requested",
        data: {
          actions: [
            {
              callId: APPROVAL_CALL_ID,
              kind: "tool-call",
              toolName: config.toolName,
              input: config.input,
            },
          ],
          sequence: 0,
          stepIndex: 0,
          turnId,
        },
      }),
      frame(220, {
        type: "input.requested",
        data: {
          requests: [
            {
              requestId: APPROVAL_REQUEST_ID,
              prompt: config.prompt,
              display: "confirmation",
              options: [
                // eve's real approval options: ids approve/deny, labels Yes/No.
                { id: "approve", label: "Yes" },
                { id: "deny", label: "No" },
              ],
              action: {
                callId: APPROVAL_CALL_ID,
                kind: "tool-call",
                toolName: config.toolName,
                input: config.input,
              },
            },
          ],
          sequence: 0,
          stepIndex: 0,
          turnId,
        },
      }),
      frame(60, {
        type: "session.waiting",
        data: {
          continuationToken: `eve:mock:${Math.random().toString(36).slice(2, 10)}`,
          wait: "next-user-message",
        },
      }),
    ];
  }

  const approved = decision.optionId !== "deny";

  return [
    frame(120, {
      type: "action.result",
      data: {
        result: {
          callId: APPROVAL_CALL_ID,
          kind: "tool-result",
          toolName: config.toolName,
          output: approved
            ? config.approvedOutput
            : {
                denied: true,
                note: "The user denied this call. execute() never ran.",
              },
        },
        sequence: 0,
        status: approved ? "completed" : "rejected",
        stepIndex: 0,
        turnId,
      },
    }),
    frame(60, {
      type: "step.completed",
      data: {
        finishReason: "tool-calls",
        sequence: 0,
        stepIndex: 0,
        turnId,
        usage: { inputTokens: 1_460, outputTokens: 74 },
      },
    }),
    frame(240, {
      type: "step.started",
      data: { sequence: 0, stepIndex: 1, turnId },
    }),
    ...textFrames(approved ? config.approvedReply : config.deniedReply, {
      turnId,
      stepIndex: 1,
      sequence: 12,
    }),
    ...closingFrames(turnId, {
      stepIndex: 1,
      inputTokens: 2_140,
      outputTokens: 164,
    }),
  ];
}

/**
 * Capability 04's fixture. The replies are deliberately longer than the other
 * tabs', because the whole interaction is dropping the stream *while* text is
 * still arriving — there has to be something to interrupt.
 */
const DURABILITY_REPLIES: Record<string, string> = {
  "Explain how an eve turn survives a crash, in a few sentences.":
    "Every turn runs as a durable workflow, and each step is a checkpoint written before the step is considered done. If the process dies mid-turn, the turn is not lost and it does not start over from your original message: the runtime picks it back up from the last completed step, because the recorded history is what the turn resumes from rather than anything held in memory. The event stream is recorded the same way, which is why a client can drop its connection, come back with a cursor, and carry on without missing anything. Nothing about this is code you write — you write tools and instructions, and the durability comes from the framework underneath.",
  "What is the difference between a session, a turn, and a step?":
    "A session is the durable conversation: it holds the history and it is what a continuation token resumes. A turn is one pass triggered by one user message, from that message to the moment the session parks again waiting for the next one. A step is a single model call inside a turn, so a turn that calls two tools before answering has several steps, each of which checkpoints on its own. The identifiers follow that shape: you stream and inspect by session id, cancel by turn id, and read usage per step. Steps are also the unit of resumption, which is why a completed step never runs twice.",
};

export function mockDurabilityRun(preset: string): MockFrame[] {
  const turnId = MOCK_TURN_ID;
  const reply =
    DURABILITY_REPLIES[preset] ??
    DURABILITY_REPLIES[
      "Explain how an eve turn survives a crash, in a few sentences."
    ];

  return [
    ...openingFrames(preset, turnId),
    ...textFrames(reply, { turnId, stepIndex: 0, sequence: 4 }),
    ...closingFrames(turnId, {
      stepIndex: 0,
      inputTokens: 1_120,
      outputTokens: 214,
    }),
  ];
}

/**
 * Capability 05's fixture: `write_file` then `bash`, the two built-in tools that
 * proxy into the sandbox. Input and output match the framework's real schemas —
 * `write_file` takes `{ content, filePath }` and returns `{ existed, path }`;
 * `bash` takes `{ command }` and returns `{ exitCode, stderr, stdout, truncated }`.
 *
 * The script is POSIX shell on purpose. `node` and `python` exist in a hosted
 * Vercel Sandbox but not in the local just-bash interpreter, and the agent's
 * instructions tell it to write shell for exactly that reason.
 */
const PRIME_SCRIPT = `#!/bin/sh
# Sum the first 50 primes using shell arithmetic only.
count=0
n=2
sum=0
while [ "$count" -lt 50 ]; do
  i=2
  prime=1
  while [ $((i * i)) -le "$n" ]; do
    if [ $((n % i)) -eq 0 ]; then
      prime=0
      break
    fi
    i=$((i + 1))
  done
  if [ "$prime" -eq 1 ]; then
    sum=$((sum + n))
    count=$((count + 1))
  fi
  n=$((n + 1))
done
echo "count=$count last=$((n - 1)) sum=$sum"`;

const ENV_SCRIPT = `#!/bin/sh
# What does this sandbox actually have in its environment?
echo "variables visible here: $(env | wc -l | tr -d ' ')"
env | cut -d= -f1 | sort | head -8`;

const SANDBOX_PRESETS = {
  "Write a script that sums the first 50 primes, save it as /workspace/primes.sh, run it, and tell me the result.":
    {
      filePath: "/workspace/primes.sh",
      script: PRIME_SCRIPT,
      command: "sh /workspace/primes.sh",
      stdout: "count=50 last=229 sum=5117\n",
      exitCode: 0,
      reply:
        "I wrote /workspace/primes.sh as a POSIX shell script and ran it. It reports count=50, last=229, sum=5117 — so the first 50 primes end at 229 and add up to 5,117. It exited 0. That script ran in the sandbox, not in the app that served this page.",
    },
  "Write a script that counts the sandbox’s environment variables, save it as /workspace/env_count.sh, run it, and report what you find.":
    {
      filePath: "/workspace/env_count.sh",
      script: ENV_SCRIPT,
      command: "sh /workspace/env_count.sh",
      stdout: `variables visible here: 11
HOME
HOSTNAME
LANG
PATH
PWD
SHLVL
TERM
TMPDIR
`,
      exitCode: 0,
      reply:
        "The script found 11 environment variables in the sandbox, and they are all ordinary shell scaffolding: HOME, HOSTNAME, LANG, PATH, PWD, SHLVL, TERM, TMPDIR. None of them belong to the application — no gateway key, no OIDC token, nothing the app runtime holds. That is the boundary rather than an accident of configuration: this is a different machine from the one running the app.",
    },
} as const;

type SandboxPreset = keyof typeof SANDBOX_PRESETS;

const DEFAULT_SANDBOX_PRESET: SandboxPreset =

  "Write a script that sums the first 50 primes, save it as /workspace/primes.sh, run it, and tell me the result.";

export function mockSandboxRun(preset: string): MockFrame[] {
  const turnId = MOCK_TURN_ID;
  const config =
    SANDBOX_PRESETS[preset as SandboxPreset] ??
    SANDBOX_PRESETS[DEFAULT_SANDBOX_PRESET];

  return [
    ...openingFrames(preset, turnId),
    frame(520, {
      type: "actions.requested",
      data: {
        actions: [
          {
            callId: "call_mock_write",
            kind: "tool-call",
            toolName: "write_file",
            input: { content: config.script, filePath: config.filePath },
          },
        ],
        sequence: 0,
        stepIndex: 0,
        turnId,
      },
    }),
    frame(180, {
      type: "action.result",
      data: {
        result: {
          callId: "call_mock_write",
          kind: "tool-result",
          toolName: "write_file",
          output: { existed: false, path: config.filePath },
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
        sequence: 0,
        stepIndex: 0,
        turnId,
        usage: { inputTokens: 1_310, outputTokens: 186 },
      },
    }),
    frame(200, {
      type: "step.started",
      data: { sequence: 0, stepIndex: 1, turnId },
    }),
    frame(300, {
      type: "actions.requested",
      data: {
        actions: [
          {
            callId: "call_mock_bash",
            kind: "tool-call",
            toolName: "bash",
            input: { command: config.command },
          },
        ],
        sequence: 0,
        stepIndex: 1,
        turnId,
      },
    }),
    frame(640, {
      type: "action.result",
      data: {
        result: {
          callId: "call_mock_bash",
          kind: "tool-result",
          toolName: "bash",
          output: {
            exitCode: config.exitCode,
            stderr: "",
            stdout: config.stdout,
            truncated: false,
          },
        },
        sequence: 0,
        status: "completed",
        stepIndex: 1,
        turnId,
      },
    }),
    frame(60, {
      type: "step.completed",
      data: {
        finishReason: "tool-calls",
        sequence: 0,
        stepIndex: 1,
        turnId,
        usage: { inputTokens: 1_780, outputTokens: 38 },
      },
    }),
    frame(240, {
      type: "step.started",
      data: { sequence: 0, stepIndex: 2, turnId },
    }),
    ...textFrames(config.reply, { turnId, stepIndex: 2, sequence: 20 }),
    ...closingFrames(turnId, {
      stepIndex: 2,
      inputTokens: 2_460,
      outputTokens: 142,
    }),
  ];
}

/**
 * Capability 06's fixture.
 *
 * A declared subagent call arrives as an action of kind `subagent-call` carrying
 * `subagentName`, and the parent stream then gets the control-plane pair
 * `subagent.called` (with the `childSessionId` a client can attach to) and
 * `subagent.completed`. The fixture stops at those documented parent-stream
 * events: it does not synthesise the child's own step events, because for a
 * declared subagent those live on the child's stream, which a fixture has no
 * honest way to stand in for.
 */
const SUBAGENT_PRESETS = {
  "Ask the docs specialist which eve directory handles recurring work.": {
    message:
      "Which directory in an eve project holds recurring work, and what happens to those files when the project is deployed to Vercel?",
    childOutput:
      "Recurring work lives in `agent/schedules/`, one file per schedule. Deployed on Vercel, eve assembles those authored schedules into the project's Cron Jobs, so you do not configure cron separately. Schedules are root-only — a declared subagent cannot author them.",
    reply:
      "The docs specialist says recurring work goes in agent/schedules/, one file per schedule, and that eve turns those files into the project's Vercel Cron Jobs on deploy. It also flagged that schedules are root-only, so a subagent can't declare them. I passed it the question and nothing else — it has its own instructions and never saw this conversation.",
  },
  "Have the docs specialist summarise how channels differ from connections.": {
    message:
      "Explain the difference between agent/channels/ and agent/connections/ in an eve project.",
    childOutput:
      "`agent/channels/` is inbound: it is how a person or platform reaches the agent. The built-in `eve` channel is the HTTP API, and Slack, Discord, Teams, GitHub, Linear, Telegram and Twilio are authored channels. `agent/connections/` is outbound: an MCP server or OpenAPI service mounted there turns its operations into tools the model can call. One is a door in, the other is a door out.",
    reply:
      "Neatly put by the specialist: channels are inbound and connections are outbound. agent/channels/ is how someone reaches the agent — the built-in eve channel is the HTTP API this page uses, and Slack, Discord, Teams, GitHub, Linear, Telegram and Twilio are authored channels. agent/connections/ is the other direction: mount an MCP or OpenAPI service there and its operations become tools the model can call.",
  },
} as const;

type SubagentPreset = keyof typeof SUBAGENT_PRESETS;

const DEFAULT_SUBAGENT_PRESET: SubagentPreset =
  "Ask the docs specialist which eve directory handles recurring work.";

export function mockSubagentsRun(preset: string): MockFrame[] {
  const turnId = MOCK_TURN_ID;
  const config =
    SUBAGENT_PRESETS[preset as SubagentPreset] ??
    SUBAGENT_PRESETS[DEFAULT_SUBAGENT_PRESET];
  const callId = "call_mock_subagent";
  const childSessionId = mockSessionId();

  return [
    ...openingFrames(preset, turnId),
    frame(430, {
      type: "actions.requested",
      data: {
        actions: [
          {
            callId,
            kind: "subagent-call",
            name: "docs_scout",
            nodeId: "node_mock_0",
            subagentName: "docs_scout",
            description:
              "Answers precise questions about eve's own directory layout and which capability belongs in which folder.",
            input: { message: config.message },
          },
        ],
        sequence: 0,
        stepIndex: 0,
        turnId,
      },
    }),
    frame(120, {
      type: "subagent.called",
      data: {
        callId,
        childSessionId,
        name: "docs_scout",
        sequence: 0,
        sessionId: "wrun_parent_mock",
        toolName: "docs_scout",
        turnId,
        workflowId: "workflow//eve//workflowEntry",
      },
    }),
    frame(1_400, {
      type: "subagent.completed",
      data: { callId, output: config.childOutput, subagentName: "docs_scout" },
    }),
    frame(90, {
      type: "action.result",
      data: {
        result: {
          callId,
          kind: "subagent-result",
          subagentName: "docs_scout",
          output: config.childOutput,
          usage: {
            cacheReadTokens: 0,
            cacheWriteTokens: 0,
            inputTokens: 640,
            outputTokens: 96,
          },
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
        sequence: 0,
        stepIndex: 0,
        turnId,
        usage: { inputTokens: 1_290, outputTokens: 58 },
      },
    }),
    frame(240, {
      type: "step.started",
      data: { sequence: 0, stepIndex: 1, turnId },
    }),
    ...textFrames(config.reply, { turnId, stepIndex: 1, sequence: 16 }),
    ...closingFrames(turnId, {
      stepIndex: 1,
      inputTokens: 2_040,
      outputTokens: 138,
    }),
  ];
}

/** What `agent/tools/get_demo_metrics.ts` actually returns, per period. */
function demoMetrics(period: "this_week" | "last_week") {
  const rows = {
    this_week: {
      periodLabel: "this week",
      sessionsStarted: 1_284,
      turnsCompleted: 3_910,
      approvalsDenied: 37,
      medianTimeToFirstEventMs: 412,
    },
    last_week: {
      periodLabel: "last week",
      sessionsStarted: 1_046,
      turnsCompleted: 2_988,
      approvalsDenied: 51,
      medianTimeToFirstEventMs: 486,
    },
  } as const;

  return {
    period,
    ...rows[period],
    source: "synthetic sample data for a demo, not real analytics",
    runtime: { host: "local", appRuntimeEnvVarCount: 68 },
  };
}

const COMPARE_QUESTION = "Compare this week's metrics to last week's.";

const TOOL_REPLIES: Record<string, string> = {
  "What are this demo's current metrics?":
    "This week the demo started 1,284 sessions and completed 3,910 turns, with a median time to first event of 412 ms and 37 approvals denied. Worth saying plainly: those are synthetic sample figures the tool labels as such, not real analytics.",
  [COMPARE_QUESTION]:
    "Sessions are up from 1,046 to 1,284 week over week and completed turns from 2,988 to 3,910, so roughly a 23% increase in both. Median time to first event improved from 486 ms to 412 ms, and denied approvals fell from 51 to 37. All of it is synthetic sample data, which the tool says in its own output.",
};

/**
 * Capability 02's fixture. The comparison preset requests both periods in one
 * `actions.requested` event, because a model that needs two independent lookups
 * asks for them together and eve streams the calls before executing them.
 */
export function mockToolsRun(preset: string): MockFrame[] {
  const turnId = MOCK_TURN_ID;
  const comparing = preset === COMPARE_QUESTION;
  const periods: Array<"this_week" | "last_week"> = comparing
    ? ["this_week", "last_week"]
    : ["this_week"];

  const calls = periods.map((period, index) => ({
    callId: `call_mock_metrics_${index}`,
    kind: "tool-call" as const,
    toolName: "get_demo_metrics",
    input: { period },
  }));

  const resultFrames = periods.map((period, index) =>
    frame(index === 0 ? 210 : 60, {
      type: "action.result",
      data: {
        result: {
          callId: `call_mock_metrics_${index}`,
          kind: "tool-result",
          toolName: "get_demo_metrics",
          output: demoMetrics(period),
        },
        sequence: 0,
        status: "completed",
        stepIndex: 0,
        turnId,
      },
    }),
  );

  return [
    ...openingFrames(preset, turnId),
    frame(380, {
      type: "actions.requested",
      data: { actions: calls, sequence: 0, stepIndex: 0, turnId },
    }),
    ...resultFrames,
    frame(50, {
      type: "step.completed",
      data: {
        finishReason: "tool-calls",
        sequence: 0,
        stepIndex: 0,
        turnId,
        usage: { inputTokens: 1_240, outputTokens: comparing ? 68 : 42 },
      },
    }),
    frame(260, {
      type: "step.started",
      data: { sequence: 0, stepIndex: 1, turnId },
    }),
    ...textFrames(
      TOOL_REPLIES[preset] ??
        TOOL_REPLIES["What are this demo's current metrics?"],
      { turnId, stepIndex: 1, sequence: 8 },
    ),
    ...closingFrames(turnId, {
      stepIndex: 1,
      inputTokens: comparing ? 2_310 : 1_920,
      outputTokens: comparing ? 148 : 96,
    }),
  ];
}
