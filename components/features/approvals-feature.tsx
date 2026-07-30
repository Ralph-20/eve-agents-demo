"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ActionTimeline } from "@/components/action-timeline";
import { ControlPanel, ResultPanel } from "@/components/features/workspace";
import {
  Badge,
  GhostButton,
  StepRow,
  SubSection,
  type Metric,
} from "@/components/ui";
import { GATED_TOOL_TS } from "@/lib/agent-source";
import { projectRun, type InputRequest } from "@/lib/eve-events";
import type { Feature } from "@/lib/features";
import { mockApprovalsRun } from "@/lib/mock";
import { useAgentRun, useElapsed } from "@/lib/use-agent-run";

const PRESETS = [
  "Publish a release note titled “Six capabilities, one folder” with the body: The demo walks through the agent directory, typed tools, human approvals, durable sessions, the sandbox, and subagents.",
  "Delete staging record staging_demo_0042.",
] as const;

/**
 * Only used if eve sends a request with no options at all; a confirmation always
 * carries its own. Labels mirror the real ones ("Yes"/"No") so the fallback
 * cannot look different from the thing it stands in for.
 */
const FALLBACK_OPTIONS = [
  { id: "approve", label: "Yes" },
  { id: "deny", label: "No" },
];

/**
 * Tone for a decision button.
 *
 * eve's real approval options carry stable ids (`approve`/`deny`) and no
 * `style`, so tone has to come from the id — keying only on `style` painted the
 * deny button green. `ask_question` options are arbitrary, and those stay
 * neutral rather than being guessed at.
 */
function optionTone(option: {
  id: string;
  style?: "default" | "primary" | "danger";
}): "default" | "success" | "danger" {
  if (option.style === "danger" || option.id === "deny") return "danger";
  if (option.style === "primary" || option.id === "approve") return "success";
  return "default";
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${String(seconds % 60).padStart(2, "0")}s`;
}

export function ApprovalsFeature({
  feature,
  live,
}: {
  feature: Feature;
  live: boolean;
}) {
  const [preset, setPreset] = useState<string>(PRESETS[0]);
  const [answering, setAnswering] = useState<string | null>(null);
  const { run, start, respond } = useAgentRun({
    live,
    mockFrames: useCallback(
      (value: string, decision?: { optionId?: string }) =>
        mockApprovalsRun(value, decision),
      [],
    ),
  });

  const projection = projectRun(run.events);
  const pending = run.status === "starting" || run.status === "streaming";
  const request: InputRequest | undefined = projection.pendingInput[0];

  // The clock starts when the turn parks and stops when the request is
  // answered, so the number on screen is how long the pause actually held.
  const parkedSinceRef = useRef<number | null>(null);
  const [parkedSince, setParkedSince] = useState<number | null>(null);
  useEffect(() => {
    if (request && parkedSinceRef.current === null) {
      parkedSinceRef.current = Date.now();
      setParkedSince(parkedSinceRef.current);
    }
    if (!request && parkedSinceRef.current !== null) {
      parkedSinceRef.current = null;
      setParkedSince(null);
    }
  }, [request]);
  const parkedFor = useElapsed(parkedSince);
  const [heldFor, setHeldFor] = useState<number | null>(null);

  const status = request
    ? "session.waiting"
    : run.status === "streaming" || run.status === "starting"
      ? "streaming"
      : run.status === "waiting"
        ? "turn.completed"
        : run.status;

  const metrics: Metric[] = [
    { label: "Session ID", value: run.sessionId ?? "—" },
    {
      label: "Status",
      value: status,
      tone: request ? "amber" : status === "turn.completed" ? "success" : "blue",
    },
    {
      label: "Parked for",
      value:
        request !== undefined
          ? formatDuration(parkedFor)
          : heldFor !== null
            ? `${formatDuration(heldFor)} (released)`
            : "—",
      tone: request ? "amber" : "default",
    },
    { label: "Steps", value: String(projection.stepCount) },
  ];

  async function answer(optionId: string) {
    setAnswering(optionId);
    setHeldFor(parkedSinceRef.current ? Date.now() - parkedSinceRef.current : 0);
    try {
      await respond([{ requestId: request!.requestId, optionId }]);
    } finally {
      setAnswering(null);
    }
  }

  const options = request?.options?.length ? request.options : FALLBACK_OPTIONS;

  return (
    <>
      <ControlPanel
        feature={feature}
        presets={PRESETS}
        preset={preset}
        onPresetChange={setPreset}
        pending={pending}
        onRun={() => void start(preset)}
        runLabel="Send to agent"
        snippet={GATED_TOOL_TS}
        snippetLabel="agent/tools/publish_release_note.ts"
      />

      <ResultPanel
        run={run}
        projection={projection}
        metrics={metrics}
        statusBadges={request ? <Badge tone="amber">Parked</Badge> : null}
        emptyHint="Send a preset. The agent will decide to call a gated tool, and the turn will stop and wait for you before that tool runs."
        takeaway={
          <>
            The pause is durable, not a held connection. eve checkpointed the
            turn at{" "}
            <span className="font-mono text-[12px]">session.waiting</span> and is
            spending nothing while it waits — close this tab, redeploy the app,
            come back tomorrow, and the same turn is still parked at the same
            step, because every turn is a workflow with the decision recorded as
            a checkpoint. Denying stops the call <em>before</em>{" "}
            <span className="font-mono text-[12px]">execute</span> runs, which is
            different from undoing it afterwards, and it is why gating a
            non-idempotent side effect on approval also makes it safe against a
            replayed step.
          </>
        }
      >
        {request ? (
          <SubSection
            label="Waiting on you"
            aside={
              <span className="font-mono text-[10px] text-amber">
                input.requested
              </span>
            }
          >
            <StepRow
              index="!"
              tone="amber"
              title={request.action?.toolName ?? "approval"}
              aside={<Badge tone="amber">Needs a decision</Badge>}
            >
              <p className="text-[13px] leading-relaxed text-fg-secondary">
                {request.prompt}
              </p>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                {options.map((option) => (
                  <GhostButton
                    key={option.id}
                    tone={optionTone(option)}
                    pending={answering === option.id}
                    pendingLabel={`${option.label}…`}
                    disabled={answering !== null}
                    onClick={() => void answer(option.id)}
                  >
                    {option.label}
                  </GhostButton>
                ))}
              </div>
            </StepRow>
          </SubSection>
        ) : null}

        <ActionTimeline actions={projection.actions} label="Gated tool call" />
      </ResultPanel>
    </>
  );
}
