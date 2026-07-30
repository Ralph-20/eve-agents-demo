import { disableTool } from "eve/tools";

/**
 * Turns off the built-in `web_search` tool.
 *
 * `web_search` has no local executor — the model provider runs it and bills for
 * it. Nothing this demo demonstrates involves searching the web, so leaving it
 * advertised only gives an anonymous visitor a way to spend provider credit, and
 * gives the agent a capability it would otherwise describe itself as having.
 */
export default disableTool();
