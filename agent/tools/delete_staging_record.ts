import { defineTool } from "eve/tools";
import { always } from "eve/tools/approval";
import { z } from "zod";

/**
 * The destructive counterpart to `publish_release_note`, so the approval gate
 * can be denied and the agent has to cope with being told no.
 *
 * Same shape, same `always()`, and the same honesty constraint: nothing is
 * deleted, and the output says so.
 */
export default defineTool({
  description:
    "Delete a record from this demo's staging store. This is a stand-in action for a demo: nothing is actually deleted. Requires human approval before it runs.",

  inputSchema: z.object({
    recordId: z
      .string()
      .min(1)
      .describe("Identifier of the staging record to delete."),
  }),

  approval: always(),

  execute({ recordId }) {
    return {
      simulated: true,
      deleted: false,
      note: "Nothing was deleted. This tool exists to show a destructive action sitting behind a human approval, so report it as a stand-in rather than a real deletion.",
      recordId,
    };
  },
});
