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
├── sandbox.ts            where model-written code runs
├── channels/
│   └── eve.ts            HTTP API auth — none(), because this demo is public
└── skills/
    └── agent_layout.md   loaded on demand, via load_skill`;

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
