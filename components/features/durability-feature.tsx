"use client";

import { useCallback, useState } from "react";
import { ControlPanel, ResultPanel } from "@/components/features/workspace";
import {
  Badge,
  GhostButton,
  JsonBlock,
  SubSection,
  type Metric,
} from "@/components/ui";
import { SESSION_MODEL_SNIPPET } from "@/lib/agent-source";
import { projectRun } from "@/lib/eve-events";
import type { Feature } from "@/lib/features";
import { mockDurabilityRun } from "@/lib/mock";
import { useAgentRun } from "@/lib/use-agent-run";

const PRESETS = [
  "Explain how an eve turn survives a crash, in a few sentences.",
  "What is the difference between a session, a turn, and a step?",
] as const;

export function DurabilityFeature({
  feature,
  live,
}: {
  feature: Feature;
  live: boolean;
}) {
  const [preset, setPreset] = useState<string>(PRESETS[0]);
  const { run, start, detach, reattach, replayFromStart } = useAgentRun({
    live,
    mockFrames: useCallback((value: string) => mockDurabilityRun(value), []),
  });

  const projection = projectRun(run.events);
  const streaming = run.status === "starting" || run.status === "streaming";
  const detached = run.status === "detached";

  const metrics: Metric[] = [
    { label: "Session ID", value: run.sessionId ?? "—" },
    {
      label: "Stream attaches",
      value: run.attachCount === 0 ? "—" : String(run.attachCount),
      tone: run.attachCount > 1 ? "blue" : "default",
    },
    {
      label: "Events replayed",
      value:
        run.replayedEvents === null ? "—" : `${run.replayedEvents} from index 0`,
      tone: run.replayedEvents === null ? "default" : "success",
    },
    {
      label: "Checkpointed steps",
      value: String(projection.stepCount),
    },
  ];

  return (
    <>
      <ControlPanel
        feature={feature}
        presets={PRESETS}
        preset={preset}
        onPresetChange={setPreset}
        pending={streaming}
        onRun={() => void start(preset)}
        snippet={SESSION_MODEL_SNIPPET}
        snippetLabel="session → turn → step"
      >
        {/* Drop the stream while text is still arriving, then come back for the
            rest. The turn never stops on the server, so there is something to
            come back to. */}
        <div className="flex flex-col gap-2 sm:flex-row">
          <GhostButton
            tone="danger"
            disabled={!streaming}
            onClick={detach}
            title="Aborts this client's stream. The server keeps finishing the turn."
          >
            Drop the stream
          </GhostButton>
          <GhostButton
            tone="success"
            disabled={!detached}
            onClick={() => void reattach()}
            title="Re-attaches at the cursor: startIndex = events already rendered."
          >
            Re-attach{run.consumed > 0 ? ` at ${run.consumed}` : ""}
          </GhostButton>
        </div>

        <GhostButton
          disabled={run.sessionId === null || streaming}
          onClick={() => void replayFromStart()}
          title="Re-reads the whole stream from index 0 without changing what is rendered."
        >
          Replay the stream from index 0
        </GhostButton>
      </ControlPanel>

      <ResultPanel
        run={run}
        projection={projection}
        metrics={metrics}
        statusBadges={
          run.resumedFrom !== null ? (
            <Badge tone="blue">resumed at {run.resumedFrom}</Badge>
          ) : null
        }
        emptyHint="Send a preset, then drop the stream while the reply is still arriving and re-attach. The event list continues from where it stopped."
        takeaway={
          <>
            Dropping the stream did not stop the turn — a client-side stop is
            local, and the server kept working and kept billing. Re-attaching
            passed{" "}
            <span className="font-mono text-[12px]">
              startIndex={run.resumedFrom ?? run.consumed}
            </span>
            , an absolute event count, so the events that arrived while
            disconnected were not skipped and none arrived twice. The same
            property is what makes a crash or a redeploy survivable: each step is
            checkpointed before it counts as done, so a resumed turn continues
            from the last completed step instead of re-running the whole thing.
            To actually stop a turn you have to POST the session&rsquo;s cancel
            route.
            {run.replayedEvents !== null
              ? ` The replay just re-read all ${run.replayedEvents} events from index 0 — the stream is a recorded log, not a live-only feed.`
              : ""}
          </>
        }
      >
        {run.sessionId ? (
          <SubSection
            label="The handles"
            aside={
              <span className="font-mono text-[10px] text-fg-tertiary">
                identical across attach cycles
              </span>
            }
          >
            <JsonBlock
              value={{
                sessionId: run.sessionId,
                turnId: projection.turnId,
                streamCursor: run.consumed,
                attaches: run.attachCount,
                resumedFrom: run.resumedFrom,
                continuationToken: projection.continuationToken
                  ? `${projection.continuationToken.slice(0, 12)}…`
                  : null,
              }}
              className="max-h-48"
            />
          </SubSection>
        ) : null}
      </ResultPanel>
    </>
  );
}
