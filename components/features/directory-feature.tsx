"use client";

import { useCallback, useState } from "react";
import { ControlPanel, ResultPanel } from "@/components/features/workspace";
import type { Metric } from "@/components/ui";
import { DIRECTORY_SNIPPET } from "@/lib/agent-source";
import { projectRun } from "@/lib/eve-events";
import type { Feature } from "@/lib/features";
import { mockDirectoryRun } from "@/lib/mock";
import { useAgentRun } from "@/lib/use-agent-run";

const PRESETS = [
  "What can you do?",
  "How is an eve agent laid out on disk?",
  "Walk me through how this demo site is built.",
] as const;

export function DirectoryFeature({
  feature,
  live,
}: {
  feature: Feature;
  live: boolean;
}) {
  const [preset, setPreset] = useState<string>(PRESETS[0]);
  const { run, start } = useAgentRun({
    live,
    mockFrames: useCallback((value: string) => mockDirectoryRun(value), []),
  });

  const projection = projectRun(run.events);
  const pending = run.status === "starting" || run.status === "streaming";
  const loadedSkill = projection.actions.some(
    (action) => action.request.kind === "load-skill",
  );

  const metrics: Metric[] = [
    { label: "Session ID", value: run.sessionId ?? "—" },
    { label: "Model", value: projection.modelId ?? "—", tone: "blue" },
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
        snippet={DIRECTORY_SNIPPET}
        snippetLabel="the agent directory"
      />

      <ResultPanel
        run={run}
        projection={projection}
        metrics={metrics}
        emptyHint="Send a preset to open a session. The reply, the model that answered, and every raw event on the wire will appear here."
        takeaway={
          <>
            Nothing above was configured in this page&rsquo;s code. The model came
            from one line in{" "}
            <span className="font-mono text-[12px]">agent/agent.ts</span> — a bare
            AI Gateway id, so no provider SDK is imported and no provider key
            exists in this project — and the persona came from{" "}
            <span className="font-mono text-[12px]">agent/instructions.md</span>.
            eve found both by their path, which is why adding a capability means
            adding a file rather than registering one.
            {loadedSkill
              ? " This answer took two model steps because the agent loaded a skill first: agent/skills/agent_layout.md is not in its always-on prompt, so it read it on demand."
              : ""}
          </>
        }
      />
    </>
  );
}
