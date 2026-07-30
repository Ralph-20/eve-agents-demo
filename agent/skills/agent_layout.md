---
description: Use when the user asks how an eve agent is laid out on disk, which directory holds which capability, or where a new capability belongs.
---

An eve agent is a directory. A file's location is what makes it a capability,
and for most slots the filename is also the capability's name.

The two files a minimal agent needs:

- `agent/instructions.md` — the always-on system prompt.
- `agent/agent.ts` — runtime config: the model, limits, compaction. Omit it and
  eve defaults to `anthropic/claude-sonnet-5`; include it and `model` is
  required.

Capabilities are added as directories beside those:

- `tools/` — typed functions the model can call. One file per tool, and the
  filename is the tool name.
- `skills/` — markdown procedures the model loads on demand with `load_skill`,
  instead of carrying them on every turn. This document is one.
- `channels/` — how people reach the agent. The built-in `eve` channel is the
  HTTP API; Slack, Discord, Teams, GitHub, Linear, Telegram and Twilio are
  authored channels.
- `connections/` — MCP and OpenAPI services, whose operations become tools.
- `sandbox/` — the isolated bash environment, and any files seeded into it.
- `subagents/` — specialist agents the root agent delegates to. Each has its own
  instructions, tools and sandbox, and inherits nothing from the root.
- `schedules/` — recurring work, which becomes Vercel Cron Jobs when deployed.
- `lib/` — plain shared code the other agent files import. Not a capability.

`evals/` sits beside `agent/`, not inside it, and holds the checks that measure
whether the agent actually does its job.

When someone asks where something belongs, answer with the path and the reason
the path matters: eve discovers the file, so there is no registry to update and
no name to repeat in the definition.
