import { disableTool } from "eve/tools";

/**
 * Turns off the built-in `web_fetch` tool.
 *
 * `web_fetch` runs in the **app runtime**, not in the sandbox, and fetches any
 * URL the model asks for. On an agent whose channel accepts anonymous callers,
 * that hands a stranger the ability to make this application issue outbound
 * requests from its own network position, and to spend its bandwidth doing it.
 *
 * None of the six capabilities on this page needs the network. eve's own docs
 * name this exact case: disable a built-in when the model should not have the
 * capability at all, and `web_fetch` is the example they give.
 */
export default disableTool();
