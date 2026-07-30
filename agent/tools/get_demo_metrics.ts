import { defineTool } from "eve/tools";
import { z } from "zod";

/**
 * The filename IS the tool name: the model sees `get_demo_metrics`, and there
 * is no registry entry or `name` field repeating it anywhere.
 *
 * The numbers are synthetic and deliberately labelled as such in the return
 * value, so the model tells a visitor the truth about what it just read. What is
 * real is where this code runs: in the app runtime, with `process.env` in reach.
 * The model chose *when* to call this; this file decides what it is allowed to
 * do and what comes back.
 */

const PERIODS = {
  this_week: {
    label: "this week",
    sessionsStarted: 1_284,
    turnsCompleted: 3_910,
    approvalsDenied: 37,
    medianTimeToFirstEventMs: 412,
  },
  last_week: {
    label: "last week",
    sessionsStarted: 1_046,
    turnsCompleted: 2_988,
    approvalsDenied: 51,
    medianTimeToFirstEventMs: 486,
  },
} as const;

export default defineTool({
  description:
    "Look up this demo site's own usage metrics for a period. Returns synthetic sample figures, not real analytics — say so when you report them.",

  inputSchema: z.object({
    period: z
      .enum(["this_week", "last_week"])
      .describe("Which period to report. Call once per period to compare two."),
  }),

  execute({ period }) {
    const data = PERIODS[period];

    return {
      period,
      periodLabel: data.label,
      sessionsStarted: data.sessionsStarted,
      turnsCompleted: data.turnsCompleted,
      approvalsDenied: data.approvalsDenied,
      medianTimeToFirstEventMs: data.medianTimeToFirstEventMs,

      // Synthetic, and labelled inside the payload rather than only in a
      // comment — the model reads this field and repeats the caveat.
      source: "synthetic sample data for a demo, not real analytics",

      // Evidence of the trust boundary this tab is about: an authored tool runs
      // in the app runtime and can read the environment. Only the fact that a
      // variable exists is reported — never a value.
      runtime: {
        host: process.env.VERCEL ? "vercel" : "local",
        // The sandbox in capability 05 sees none of these.
        appRuntimeEnvVarCount: Object.keys(process.env).length,
      },
    };
  },
});
