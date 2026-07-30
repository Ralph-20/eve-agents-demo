/**
 * Excerpts of this repository's own `agent/` directory, shown in the read-only
 * code boxes beside each capability.
 *
 * These are copies of the real files, trimmed to the lines that carry the
 * point. If you change a file under `agent/`, change its excerpt here too — a
 * code box that disagrees with the running agent is worse than no code box,
 * because the whole claim of this page is that what you see is what runs.
 */

export const AGENT_TREE = `agent/
├── agent.ts              model + token limits
├── instructions.md       always-on system prompt
├── sandbox.ts            where code the model writes runs
├── channels/
│   └── eve.ts            HTTP API auth — none(), because this demo is public
├── skills/
│   └── agent_layout.md   loaded on demand, via load_skill
├── tools/
│   ├── get_demo_metrics.ts       the filename is the tool name
│   ├── publish_release_note.ts   gated: approval: always()
│   ├── delete_staging_record.ts  gated: approval: always()
│   ├── agent.ts                  disableTool() — no self-delegation
│   ├── web_fetch.ts              disableTool() — no outbound fetches
│   └── web_search.ts             disableTool() — no provider searches
└── subagents/
    └── docs_scout/           a specialist; inherits nothing
        ├── agent.ts          description is required
        ├── instructions.md
        └── tools/            disableTool() x7 — inherits no
                              disables either, so the root's
                              lockdown is repeated here`;

export const AGENT_TS = `// agent/agent.ts
import { defineAgent } from "eve";

export default defineAgent({
  // A bare AI Gateway model id: no provider SDK, no provider key.
  // Gateway ids are dot-versioned ("claude-haiku-4.5"); the hyphenated
  // spelling is the direct-provider form and will not resolve.
  model: "anthropic/claude-haiku-4.5",

  // Token budgets, not step counts — tokens are what a runaway loop
  // actually spends. Crossing either one parks the session.
  limits: {
    maxInputTokensPerSession: 150_000,
    maxOutputTokensPerSession: 8_000,
  },
});`;

export const INSTRUCTIONS_MD = `# agent/instructions.md (excerpt)

You are the guide for a public demo site about eve, the open-source
framework you are built with. Visitors click a preset question and watch
your session's raw event stream, so your job is to explain eve
accurately and briefly.

- Two to four sentences unless the question genuinely needs more.
- Name the actual file or directory when it is relevant — agent/tools/,
  agent/skills/, instructions.md — because seeing the filesystem model
  is why someone is on this page.
- If you are asked how the agent is laid out on disk, load your skill
  first and answer from it rather than from memory.

eve is in beta. Never describe it as generally available.
You are an automated AI agent. Say so plainly if anyone asks.`;

/** One string for capability 01's code box: the directory, then the two files. */
export const DIRECTORY_SNIPPET = `${AGENT_TREE}

${AGENT_TS}

${INSTRUCTIONS_MD}`;

export const GET_DEMO_METRICS_TS = `// agent/tools/get_demo_metrics.ts
//
// The filename IS the tool name. The model sees "get_demo_metrics";
// nothing repeats that name in the definition, and there is no
// registry to add it to.
import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  // Written for the model: this is how it decides when to call.
  description:
    "Look up this demo site's own usage metrics for a period. " +
    "Returns synthetic sample figures, not real analytics — " +
    "say so when you report them.",

  // The model must produce input matching this schema, or the call
  // does not reach execute() at all.
  inputSchema: z.object({
    period: z
      .enum(["this_week", "last_week"])
      .describe("Which period to report. Call once per period to compare two."),
  }),

  execute({ period }) {
    const data = PERIODS[period];

    return {
      period,
      sessionsStarted: data.sessionsStarted,
      turnsCompleted: data.turnsCompleted,
      // Labelled in the payload, not just in a comment, so the model
      // repeats the caveat to whoever asked.
      source: "synthetic sample data for a demo, not real analytics",
      runtime: {
        host: process.env.VERCEL ? "vercel" : "local",
        // This code runs in the app runtime, so process.env is right
        // here. Only the count is reported — never a value. The
        // sandbox in capability 05 sees none of it.
        appRuntimeEnvVarCount: Object.keys(process.env).length,
      },
    };
  },
});`;

export const SUBAGENT_TS = `agent/subagents/docs_scout/
├── agent.ts          description is REQUIRED
└── instructions.md   its own prompt, not the root's

// agent/subagents/docs_scout/agent.ts
import { defineAgent } from "eve";

export default defineAgent({
  // This sentence IS the routing. There is no classifier and no
  // router model: the parent reads this line alongside its other
  // tools and decides. The compiler rejects a subagent without it.
  description:
    "Answers precise questions about eve's own directory layout and " +
    "which capability belongs in which folder. Delegate a question " +
    "about where something lives in an eve project, or how two eve " +
    "concepts differ.",

  model: "anthropic/claude-haiku-4.5",

  limits: {
    maxInputTokensPerSession: 60_000,
    maxOutputTokensPerSession: 4_000,
  },
});

// A declared subagent inherits NOTHING from the root. Its
// instructions, tools, skills, connections, hooks and sandbox are
// only what is authored under this directory; an absent slot falls
// back to the framework default, not to the root's version. It also
// never sees the parent's history — the parent has to pack
// everything the child needs into { message }.
//
// "Not to the root's version" includes the root's *disables*. The
// root switches web_fetch off; this child would still have had it,
// one delegation hop away, until its own tools/ directory switched
// it off too. Inheriting nothing cuts both ways.
//
// The directory name is the tool name: the root model sees a tool
// called "docs_scout", with no namespace prefix. Which is also why a
// subagent must not share a name with a tool — eve fails the build
// rather than pick a winner.

// agent/tools/agent.ts
import { disableTool } from "eve/tools";

// Switches off the root-only built-in "agent" tool, which would let
// the root delegate to a full copy of itself. Useful in a real
// agent; on a public demo it is an easy way for one turn to fan out
// into several full-price sessions.
export default disableTool();`;

export const SANDBOX_TS = `// agent/sandbox.ts
//
// The built-in bash, read_file, write_file, glob and grep tools all
// proxy into this sandbox — the model gets a shell without any of it
// running in the app runtime. /workspace is the same namespace on
// every backend.
import { defineSandbox } from "eve/sandbox";
import { justbash } from "eve/sandbox/just-bash";
import { vercel } from "eve/sandbox/vercel";

const onVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);

// Each branch is built inside a function, and that is load-bearing.
// eve strips the local backends out of a hosted bundle and leaves a
// stub that throws "Local sandbox backends are pruned from hosted
// server bundles". Constructing both eagerly ran justbash() during
// module init on Vercel and crashed the agent on every request —
// while local dev looked perfect, because nothing is pruned locally.
// Only the branch actually taken may be evaluated.
const hosted = () =>
  defineSandbox({
    backend: vercel({
      resources: { vcpus: 2 },
      // Configured, not inherited: eve's default network policy is
      // allow-all. Nothing this demo asks the model to write needs
      // the network, so the sandbox gets none.
      networkPolicy: "deny-all",
    }),
  });

const local = () => defineSandbox({ backend: justbash() });

// Explicit, rather than defaultBackend(). defaultBackend() would
// reach for Docker or microsandbox depending on what a developer
// happens to have installed, and vercel() on its own creates a
// *hosted* sandbox even from local dev — a real VM, really billed,
// every time someone runs this repo.
export default onVercel ? hosted() : local();

// Deliberately no bootstrap() and no agent/sandbox/workspace/ seeds:
// both make the Vercel build prewarm a sandbox template, and a
// prewarm failure fails the whole deploy.
//
// Deliberately no onSession() either — it runs once per durable
// session, which would create a sandbox for every visitor including
// the five capabilities that never touch one. Policy goes on the
// factory so the sandbox stays lazy.`;

/**
 * Capability 04's code box. Not a file from `agent/` — the durability model is
 * the framework's, and the point is that there is no workflow code to show.
 */
export const SESSION_MODEL_SNIPPET = `// The shape of one run, and the ids you hold onto.

session  wrun_01KYRJ…      the durable conversation
  └── turn  turn_0         one user message → one pass
        ├── step 0         one model call  ← checkpoint
        ├── step 1         one model call  ← checkpoint
        └── …
      session.waiting      parked, holding no compute

// Two handles, two jobs. Mixing them up is the common mistake:
//   continuationToken → resume the conversation (owned by the channel)
//   sessionId         → stream and inspect it   (owned by the runtime)

// Re-attach exactly, from an absolute event count:
GET /eve/v1/session/:sessionId/stream?startIndex=42
// …or pass 0 to rewind to the very first event.

// This client keeps one number — how many events it has rendered —
// and reconnects with it. Nothing is missed and nothing arrives
// twice. (Events carry meta.at and no id, so the cursor IS the
// de-dupe mechanism; there are no ids to compare.)

// You never write workflow code. Every turn is a checkpointed
// workflow on the open-source Workflow SDK, and Vercel Workflow
// once deployed. The framework owns that; you write tools and
// instructions.

// POST /eve/v1/session/:sessionId/cancel  ← the only real cancel.
// A client-side stop() just drops the stream; the server finishes
// the turn regardless, and keeps billing for it.`;

export const GATED_TOOL_TS = `// agent/tools/publish_release_note.ts
import { defineTool } from "eve/tools";
import { always } from "eve/tools/approval";
import { z } from "zod";

export default defineTool({
  description:
    "Publish a release note for this demo site. This is a stand-in " +
    "action for a demo: it records the note and returns it, and " +
    "publishes nothing anywhere. Requires human approval before it runs.",

  inputSchema: z.object({
    title: z.string().min(1),
    body: z.string().min(1),
  }),

  // The whole difference. eve stops the call before execute(), emits
  // input.requested, and parks the turn at session.waiting until a
  // human answers. always() gates every call; once() gates only the
  // first in a session; never() (the default) gates nothing.
  approval: always(),

  execute({ title, body }) {
    // Only reachable after someone approved. A denial never gets here —
    // the call is stopped, not rolled back.
    return {
      simulated: true,
      published: false,
      note: "No release note left this process. […]",
      releaseNote: { title, body },
      approvedAt: new Date().toISOString(),
    };
  },
});`;
