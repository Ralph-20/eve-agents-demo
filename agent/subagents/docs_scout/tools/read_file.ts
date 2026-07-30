import { disableTool } from "eve/tools";

/**
 * Removes the built-in `read_file` tool from this subagent.
 *
 * Reaches into the sandbox, which would have to be created first. This specialist reads nothing from disk.
 *
 * A declared subagent inherits nothing — including the root agent's disables —
 * so every built-in the root switched off has to be switched off again here, or
 * the capability stays reachable one delegation hop away.
 */
export default disableTool();
