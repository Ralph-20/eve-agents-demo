import { disableTool } from "eve/tools";

/**
 * Removes the built-in `web_search` tool from this subagent.
 *
 * `web_search` is executed and billed by the model provider. This specialist has no reason to search the web, and an anonymous visitor has no business spending provider credit through it.
 *
 * A declared subagent inherits nothing — including the root agent's disables —
 * so every built-in the root switched off has to be switched off again here, or
 * the capability stays reachable one delegation hop away.
 */
export default disableTool();
