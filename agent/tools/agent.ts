import { disableTool } from "eve/tools";

/**
 * Turns off the root-only built-in `agent` tool.
 *
 * By default the root session can delegate to a fresh copy of itself. That is
 * useful in a real agent and wrong here: on a public demo it is an easy way for
 * one visitor's turn to fan out into several full-price sessions, and this page
 * has a declared specialist (`subagents/docs_scout/`) for the one delegation it
 * actually wants to show.
 *
 * An authored file at `agent/tools/agent.ts` takes priority over the built-in,
 * which is how any built-in tool gets replaced or removed.
 */
export default disableTool();
