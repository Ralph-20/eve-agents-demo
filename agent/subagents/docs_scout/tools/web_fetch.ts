import { disableTool } from "eve/tools";

/**
 * Removes the built-in `web_fetch` tool from this subagent.
 *
 * `web_fetch` runs in the app runtime and fetches any URL the model asks for. Reachable through delegation from a channel that accepts anonymous callers, that is an outbound-request vector with this application's own network position behind it.
 *
 * A declared subagent inherits nothing — including the root agent's disables —
 * so every built-in the root switched off has to be switched off again here, or
 * the capability stays reachable one delegation hop away.
 */
export default disableTool();
