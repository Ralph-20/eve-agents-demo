"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ActionTimeline } from "@/components/action-timeline";
import { ControlPanel, ResultPanel } from "@/components/features/workspace";
import {
  Badge,
  LogBlock,
  StepRow,
  SubSection,
  type Metric,
} from "@/components/ui";
import { SUBAGENT_TS } from "@/lib/agent-source";
import { streamSession } from "@/lib/eve-client";
import {
  eventTone,
  projectRun,
  type EveEvent,
  type SubagentRecord,
} from "@/lib/eve-events";
import type { Feature } from "@/lib/features";
import { mockSubagentsRun } from "@/lib/mock";
import { useAgentRun } from "@/lib/use-agent-run";

const PRESETS = [
  "Ask the docs specialist which eve directory handles recurring work.",
  "Have the docs specialist summarise how channels differ from connections.",
] as const;

/**
 * Child-session events, fetched per `childSessionId`.
 *
 * A declared subagent runs in its own session with its own stream: the parent
 * stream carries only `subagent.called` and `subagent.completed`. So to show the
 * child's own progress there is nothing to wait for on the parent — you take the
 * `childSessionId` and attach to `/eve/v1/session/<id>/stream` yourself, which is
 * what this does.
 */
function useChildStreams(
  subagents: readonly SubagentRecord[],
  enabled: boolean,
): Record<string, readonly EveEvent[]> {
  const [byCallId, setByCallId] = useState<Record<string, EveEvent[]>>({});
  const attached = useRef(new Set<string>());

  useEffect(() => {
    if (!enabled) return;

    for (const child of subagents) {
      const sessionId = child.childSessionId;
      if (!sessionId || attached.current.has(sessionId)) continue;
      attached.current.add(sessionId);

      void streamSession(sessionId, {
        startIndex: 0,
        onEvent: (event) => {
          setByCallId((prev) => ({
            ...prev,
            [child.callId]: [...(prev[child.callId] ?? []), event],
          }));
        },
      }).catch(() => {
        // The child may already have settled, or be a fixture's synthetic id.
        // Its returned output is rendered either way, so this is not an error.
      });
    }
  }, [enabled, subagents]);

  return byCallId;
}

export function SubagentsFeature({
  feature,
  live,
}: {
  feature: Feature;
  live: boolean;
}) {
  const [preset, setPreset] = useState<string>(PRESETS[0]);
  const { run, start } = useAgentRun({
    live,
    mockFrames: useCallback((value: string) => mockSubagentsRun(value), []),
  });

  const projection = projectRun(run.events);
  const pending = run.status === "starting" || run.status === "streaming";
  const childStreams = useChildStreams(projection.subagents, live);

  const delegations = projection.actions.filter(
    (action) => action.request.kind === "subagent-call",
  );

  const metrics: Metric[] = [
    { label: "Session ID", value: run.sessionId ?? "—" },
    {
      label: "Delegations",
      value: String(projection.subagents.length),
      tone: projection.subagents.length > 0 ? "blue" : "default",
    },
    {
      label: "Child session",
      value: projection.subagents[0]?.childSessionId ?? "—",
    },
    { label: "Parent steps", value: String(projection.stepCount) },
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
        snippet={SUBAGENT_TS}
        snippetLabel="agent/subagents/docs_scout/"
      />

      <ResultPanel
        run={run}
        projection={projection}
        metrics={metrics}
        statusBadges={
          projection.subagents.some((child) => child.status === "running") ? (
            <Badge tone="blue">subagent running</Badge>
          ) : null
        }
        emptyHint="Send a preset. The root agent will hand the question to a declared specialist, which runs in its own session with its own instructions."
        takeaway={
          <>
            The root agent picked{" "}
            <span className="font-mono text-[12px]">docs_scout</span> by reading
            its <span className="font-mono text-[12px]">description</span> — one
            sentence in{" "}
            <span className="font-mono text-[12px]">
              subagents/docs_scout/agent.ts
            </span>
            , not a classifier or a router model. The child got its own session
            and its own stream, and it inherited nothing: its own instructions,
            its own (empty) tool surface, no access to the root&rsquo;s skill, and
            no sight of this conversation. That is the feature rather than a
            limitation — the specialist works from a clean context containing only
            the message the parent packed for it, so the root&rsquo;s history
            cannot crowd out or mislead it. Everything it hands back is the string
            in <span className="font-mono text-[12px]">subagent.completed</span>.
          </>
        }
      >
        {projection.subagents.map((child) => {
          const childEvents = [
            ...child.childEvents,
            ...(childStreams[child.callId] ?? []),
          ];

          return (
            <SubSection
              key={child.callId}
              label={`Child session · ${child.name}`}
              aside={
                <span className="font-mono text-[10px] text-fg-tertiary">
                  {child.childSessionId ?? "no child session id"}
                </span>
              }
            >
              {/* Indented, because the point is that this is a session inside a
                  session rather than another step of the parent's turn. */}
              <div className="border-l border-line pl-3">
                <StepRow
                  index="↳"
                  tone={child.status === "completed" ? "success" : "blue"}
                  title={<span className="font-mono text-[13px]">{child.name}</span>}
                  aside={
                    <Badge tone={child.status === "completed" ? "success" : "blue"}>
                      {child.status === "completed"
                        ? "subagent.completed"
                        : "running"}
                    </Badge>
                  }
                >
                  {childEvents.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {childEvents.map((event, index) => (
                        <span
                          key={index}
                          className={`font-mono text-[10px] ${
                            eventTone(event.type) === "success"
                              ? "text-success"
                              : eventTone(event.type) === "danger"
                                ? "text-danger"
                                : "text-fg-tertiary"
                          }`}
                        >
                          {event.type}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {child.output ? (
                    <LogBlock text={child.output} tone="secondary" />
                  ) : (
                    <p className="text-[13px] text-fg-tertiary">
                      Working in its own session…
                    </p>
                  )}
                </StepRow>
              </div>
            </SubSection>
          );
        })}

        <ActionTimeline actions={delegations} label="Delegation" />
      </ResultPanel>
    </>
  );
}
