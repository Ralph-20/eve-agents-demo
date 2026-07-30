import { defineAgent } from "eve";

/**
 * The whole agent's runtime config. Everything else about this agent — its
 * prompt, its tools, its skill, its sandbox, its subagent — is a separate file
 * that eve discovers by path, which is the point capability 01 is making.
 *
 * `model` is a bare AI Gateway model id, so no provider SDK is imported and no
 * provider key exists in this project. Gateway ids are dot-versioned; the
 * hyphenated form (`claude-haiku-4-5`) is the direct-provider spelling and does
 * not resolve as a Gateway string.
 */
export default defineAgent({
  // Cheap and fast, because this page is public and every visitor's run is on
  // us. Haiku is more than enough to talk about eve's own directory layout.
  model: "anthropic/claude-haiku-4.5",

  // eve's framework-owned limits are token budgets, not step counts, which is
  // the right axis anyway: tokens are what a runaway loop actually spends. A
  // session that crosses either budget parks instead of calling the model again.
  limits: {
    maxInputTokensPerSession: 150_000,
    maxOutputTokensPerSession: 8_000,
  },

  // Compaction is on by default; these sessions are short enough never to reach
  // it, and leaving the default in place is the honest thing to demonstrate.
});
