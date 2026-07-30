import { disableTool } from "eve/tools";

/**
 * Turns off the built-in `ask_question` tool.
 *
 * The instructions tell the agent never to ask the visitor anything, because
 * this page has no text box and a question is therefore a dead end. Telling it
 * not to ask in prose only redirected it here: on a run of capability 03 the
 * model answered a self-contained preset by calling `ask_question` to
 * double-check, which parks the turn on a question instead of on the approval
 * the tab exists to demonstrate.
 *
 * A rule the model can route around is not a rule. Every preset carries the
 * arguments its tool needs, so the capability to ask is not needed — and with it
 * gone, the only thing that can park a turn here is a real approval gate.
 */
export default disableTool();
