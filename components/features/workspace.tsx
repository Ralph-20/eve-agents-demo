"use client";

import type { ReactNode } from "react";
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
import type { Feature } from "@/lib/features";
import type { RunProjection } from "@/lib/eve-events";
import type { AgentRun } from "@/lib/use-agent-run";

/**
 * The parts of the two-panel workspace every capability shares: the preset
 * picker and code box on the left, the status badges, error handling, streamed
 * reply and event inspector on the right.
 *
 * Each capability still owns its own component and decides what goes between
 * those pieces — an approval has decision buttons and a parked clock, a sandbox
 * run has a script and an exit code — but none of them re-implements how a rate
 * limit or a failed turn is rendered.
 */

export function ControlPanel({
  feature,
  presets,
  preset,
  onPresetChange,
  pending,
  onRun,
  runLabel = "Send to agent",
  pendingLabel = "Streaming…",
  snippet,
  snippetLabel,
  children,
}: {
  feature: Feature;
  presets: readonly string[];
  preset: string;
  onPresetChange: (value: string) => void;
  pending: boolean;
  onRun: () => void;
  runLabel?: string;
  pendingLabel?: string;
  snippet: string;
  snippetLabel: string;
  /** Extra controls, rendered between the button and the code box. */
  children?: ReactNode;
}) {
  return (
    <Panel>
      <PanelHeader label={`${feature.number} · ${feature.title}`}>
        <DocsLink href={feature.docsUrl} />
      </PanelHeader>
      <PanelBody>
        <Field
          label="Preset prompt"
          htmlFor={`${feature.slug}-preset`}
          hint="presets only"
        >
          <Select
            id={`${feature.slug}-preset`}
            value={preset}
            disabled={pending}
            onChange={(event) => onPresetChange(event.target.value)}
          >
            {presets.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </Field>

        <RunButton pending={pending} pendingLabel={pendingLabel} onClick={onRun}>
          {runLabel}
        </RunButton>

        {children}

        <CodeBox label={snippetLabel} code={snippet} wrap />
      </PanelBody>
    </Panel>
  );
}

export function ResultPanel({
  run,
  projection,
  metrics,
  takeaway,
  emptyHint,
  statusBadges,
  children,
}: {
  run: AgentRun;
  projection: RunProjection;
  metrics: Metric[];
  /** The "What this shows" copy for this capability. */
  takeaway: ReactNode;
  emptyHint: ReactNode;
  /** Capability-specific pills beside the default status ones. */
  statusBadges?: ReactNode;
  /** Capability-specific result content, above the reply. */
  children?: ReactNode;
}) {
  const hasRun = run.events.length > 0 || run.status !== "idle";

  return (
    <Panel>
      <PanelHeader label="Live session">
        {run.isMock ? <Badge tone="mock">Mock</Badge> : null}
        {run.status === "streaming" ? <Badge tone="blue">Streaming</Badge> : null}
        {run.status === "detached" ? <Badge tone="amber">Detached</Badge> : null}
        {run.status === "waiting" && projection.pendingInput.length === 0 ? (
          <Badge tone="success">session.waiting</Badge>
        ) : null}
        {statusBadges}
      </PanelHeader>
      <PanelBody className="flex-1">
        {run.rateLimitedFor !== null ? (
          <Notice label="Rate limited">
            {run.error} Every turn on this page spends model tokens, and anyone
            can press the button, so turns are capped per IP.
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
          <EmptyState>{emptyHint}</EmptyState>
        ) : (
          <>
            <MetricGrid metrics={metrics} />

            <WhatThisShows>{takeaway}</WhatThisShows>

            {children}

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
  );
}
