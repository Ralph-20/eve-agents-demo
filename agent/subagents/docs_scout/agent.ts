import { defineAgent } from "eve";

/**
 * A declared subagent: the only thing that makes it one is living under
 * `agent/subagents/`. Its directory name is its tool name, so the root model
 * sees a tool called `docs_scout` with no namespace prefix.
 *
 * `description` is required, and the compiler rejects a subagent without one —
 * because this sentence *is* the routing. There is no classifier and no router
 * model deciding when to delegate; the parent reads this line alongside its
 * other tools and picks.
 *
 * This child inherits nothing from the root agent. Its instructions are the ones
 * in this directory, its tool surface is whatever is authored here (nothing), and
 * it cannot see the root's skill or the root's conversation history — the parent
 * has to pack everything the child needs into the `message` it sends.
 */
export default defineAgent({
  description:
    "Answers precise questions about eve's own directory layout and which capability belongs in which folder. Delegate a question about where something lives in an eve project, or how two eve concepts differ.",

  // The same cheap model as the root. A specialist is about context and tool
  // surface, not necessarily about a bigger model.
  model: "anthropic/claude-haiku-4.5",

  limits: {
    maxInputTokensPerSession: 60_000,
    maxOutputTokensPerSession: 4_000,
  },
});
