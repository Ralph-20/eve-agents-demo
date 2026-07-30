"use client";

import { useCallback, useState } from "react";
import { EventInspector } from "@/components/event-inspector";
import {
  Badge,
  CodeBox,
  DocsLink,
  EmptyState,
  ErrorBox,
  Field,
  LogBlock,
  MetricGrid,
  Notice,
  Panel,
  PanelBody,
  PanelHeader,
  RunButton,
  Select,
  SubSection,
  WhatThisShows,
  type Metric,
} from "@/components/ui";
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
  const hasRun = run.events.length > 0 || run.status !== "idle";

  const metrics: Metric[] = [
    { label: "Session ID", value: run.sessionId ?? "—" },
    {
      label: "Model",
      value: projection.modelId ?? "—",
      tone: "blue",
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
      <Panel>
        <PanelHeader label={`${feature.number} · ${feature.title}`}>
          <DocsLink href={feature.docsUrl} />
        </PanelHeader>
        <PanelBody>
          <Field
            label="Preset prompt"
            htmlFor="directory-preset"
            hint="presets only"
          >
            <Select
              id="directory-preset"
              value={preset}
              disabled={pending}
              onChange={(event) => setPreset(event.target.value)}
            >
              {PRESETS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
          </Field>

          <RunButton
            pending={pending}
            pendingLabel="Streaming…"
            onClick={() => void start(preset)}
          >
            Send to agent
          </RunButton>

          <CodeBox label="the agent directory" code={DIRECTORY_SNIPPET} wrap />
        </PanelBody>
      </Panel>

      <Panel>
        <PanelHeader label="Live session">
          {run.isMock ? <Badge tone="mock">Mock</Badge> : null}
          {run.status === "streaming" ? <Badge tone="blue">Streaming</Badge> : null}
          {run.status === "waiting" ? (
            <Badge tone="success">session.waiting</Badge>
          ) : null}
        </PanelHeader>
        <PanelBody className="flex-1">
          {run.rateLimitedFor !== null ? (
            <Notice label="Rate limited">
              {run.error} This demo caps agent turns per IP because anyone can
              press the button and every turn spends model tokens.
            </Notice>
          ) : null}

          {run.error !== null && run.rateLimitedFor === null ? (
            <ErrorBox message={run.error} />
          ) : null}

          {projection.failure ? (
            <ErrorBox
              title={`Turn failed · ${projection.failure.code}`}
              message={projection.failure.message}
            />
          ) : null}

          {!hasRun ? (
            <EmptyState>
              Send a preset to open a session. The reply, the model that
              answered, and every raw event on the wire will appear here.
            </EmptyState>
          ) : (
            <>
              <MetricGrid metrics={metrics} />

              <WhatThisShows>
                Nothing above was configured in this page&rsquo;s code. The model
                came from one line in{" "}
                <span className="font-mono text-[12px]">agent/agent.ts</span> — a
                bare AI Gateway id, so no provider SDK is imported and no
                provider key exists in this project — and the persona came from{" "}
                <span className="font-mono text-[12px]">
                  agent/instructions.md
                </span>
                . eve found both by their path. Adding a capability means adding
                a file, not registering one.
                {projection.actions.some(
                  (action) => action.request.kind === "load-skill",
                )
                  ? " This answer took two model steps because the agent loaded a skill first: agent/skills/agent_layout.md is not in its always-on prompt, so it read it on demand."
                  : ""}
              </WhatThisShows>

              {projection.assistantText.length > 0 ? (
                <SubSection
                  label="Assistant reply"
                  aside={
                    projection.usage ? (
                      <span className="font-mono text-[10px] text-fg-tertiary">
                        {projection.usage.inputTokens} in ·{" "}
                        {projection.usage.outputTokens} out
                      </span>
                    ) : null
                  }
                >
                  <LogBlock
                    text={projection.assistantText}
                    streaming={projection.isStreamingText}
                  />
                </SubSection>
              ) : null}

              {run.events.length > 0 ? (
                <EventInspector events={run.events} />
              ) : null}
            </>
          )}
        </PanelBody>
      </Panel>
    </>
  );
}
