"use client";

import { useCallback, useState } from "react";
import { ActionTimeline } from "@/components/action-timeline";
import { ControlPanel, ResultPanel } from "@/components/features/workspace";
import type { Metric } from "@/components/ui";
import { GET_DEMO_METRICS_TS } from "@/lib/agent-source";
import { projectRun } from "@/lib/eve-events";
import type { Feature } from "@/lib/features";
import { mockToolsRun } from "@/lib/mock";
import { useAgentRun } from "@/lib/use-agent-run";

const PRESETS = [
  "What are this demo's current metrics?",
  "Compare this week's metrics to last week's.",
] as const;

export function ToolsFeature({
  feature,
  live,
}: {
  feature: Feature;
  live: boolean;
}) {
  const [preset, setPreset] = useState<string>(PRESETS[0]);
  const { run, start } = useAgentRun({
    live,
    mockFrames: useCallback((value: string) => mockToolsRun(value), []),
  });

  const projection = projectRun(run.events);
  const pending = run.status === "starting" || run.status === "streaming";
  const toolCalls = projection.actions.filter(
    (action) => action.request.kind === "tool-call",
  );

  const metrics: Metric[] = [
    { label: "Session ID", value: run.sessionId ?? "—" },
    {
      label: "Tool calls",
      value: String(toolCalls.length),
      tone: toolCalls.length > 0 ? "blue" : "default",
    },
    { label: "Steps", value: String(projection.stepCount) },
    {
      label: "Time to first event",
      value: run.ttfeMs === null ? "—" : `${run.ttfeMs} ms`,
      tone: run.ttfeMs === null ? "default" : "success",
    },
  ];

  return (
    <>
      <ControlPanel
        feature={feature}
        presets={PRESETS}
        preset={preset}
        onPresetChange={setPreset}
        pending={pending}
        onRun={() => void start(preset)}
        snippet={GET_DEMO_METRICS_TS}
        snippetLabel="agent/tools/get_demo_metrics.ts"
      />

      <ResultPanel
        run={run}
        projection={projection}
        metrics={metrics}
        emptyHint="Send a preset. The tool call will appear here as two separate events: the typed input the model chose, then the output this repository's own code returned."
        takeaway={
          <>
            The model never ran that code and never saw its credentials. It chose{" "}
            <em>when</em> to call{" "}
            <span className="font-mono text-[12px]">get_demo_metrics</span> and
            what to put in the input — which had to satisfy the zod schema to get
            through at all — and{" "}
            <span className="font-mono text-[12px]">
              agent/tools/get_demo_metrics.ts
            </span>{" "}
            decided everything else. That file runs in this app&rsquo;s own
            runtime with <span className="font-mono text-[12px]">process.env</span>{" "}
            in reach, which is why the output can report how many environment
            variables exist without ever revealing one. The sandbox in capability
            05 is the other side of that boundary: it has none of them.
          </>
        }
      >
        <ActionTimeline actions={toolCalls} />
      </ResultPanel>
    </>
  );
}
