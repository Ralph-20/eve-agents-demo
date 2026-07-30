import { disableTool } from "eve/tools";

/**
 * Removes the built-in `glob` tool from this subagent.
 *
 * Reaches into the sandbox, which would have to be created first. This specialist searches no filesystem.
 *
 * A declared subagent inherits nothing — including the root agent's disables —
 * so every built-in the root switched off has to be switched off again here, or
 * the capability stays reachable one delegation hop away.
 */
export default disableTool();
