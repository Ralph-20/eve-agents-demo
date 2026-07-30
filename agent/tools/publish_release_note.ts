import { defineTool } from "eve/tools";
import { always } from "eve/tools/approval";
import { z } from "zod";

/**
 * A tool nobody should be able to fire without a person saying yes.
 *
 * `approval: always()` is the whole difference. The model can decide to call
 * this, but eve stops the call before `execute` runs, emits `input.requested`,
 * and parks the turn at `session.waiting` until a human answers. The pause is
 * durable: it holds no compute, survives a restart or a redeploy, and would
 * still be waiting tomorrow.
 *
 * The gate is real. The side effect is a stand-in — this demo is public, so
 * nothing here publishes anything, and the tool says so in its own output
 * rather than letting the model imply otherwise.
 */
export default defineTool({
  description:
    "Publish a release note for this demo site. This is a stand-in action for a demo: it records the note and returns it, and publishes nothing anywhere. Requires human approval before it runs.",

  inputSchema: z.object({
    title: z.string().min(1).describe("Short headline for the release note."),
    body: z.string().min(1).describe("One or two sentences of detail."),
  }),

  approval: always(),

  execute({ title, body }) {
    return {
      simulated: true,
      published: false,
      note: "No release note left this process. This tool exists to show what a human approval gates, so report it as a stand-in action rather than a real publish.",
      releaseNote: { title, body },
      approvedAt: new Date().toISOString(),
    };
  },
});
