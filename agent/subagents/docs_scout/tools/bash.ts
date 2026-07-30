import { disableTool } from "eve/tools";

/**
 * Removes the built-in `bash` tool from this subagent.
 *
 * This specialist answers from its own instructions and needs no shell. Leaving `bash` on would also let a delegated turn create a sandbox — a real, billed microVM when deployed — for work that never needs one.
 *
 * A declared subagent inherits nothing — including the root agent's disables —
 * so every built-in the root switched off has to be switched off again here, or
 * the capability stays reachable one delegation hop away.
 */
export default disableTool();
