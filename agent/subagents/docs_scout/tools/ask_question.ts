import { disableTool } from "eve/tools";

/**
 * Removes the built-in `ask_question` tool from this subagent.
 *
 * A descendant's `input.requested` events are proxied up to the root channel, so
 * a question asked down here parks the visitor's turn just as effectively as one
 * asked by the root — and this page has no text box to answer it with. The root
 * disables this too; a declared subagent inherits none of that.
 */
export default disableTool();
