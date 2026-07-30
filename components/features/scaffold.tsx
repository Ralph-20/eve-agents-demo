"use client";

import { useState } from "react";
import {
  Badge,
  DocsLink,
  EmptyState,
  Field,
  Panel,
  PanelBody,
  PanelHeader,
  RunButton,
  Select,
} from "@/components/ui";
import type { Feature } from "@/lib/features";

/**
 * The workspace shell every capability shares: preset picker on the left, live
 * result on the right. Capabilities replace this with their own two panels as
 * each one is wired to the embedded agent; until then the controls are real and
 * the run button is inert, rather than showing a result nothing produced.
 */
export function CapabilityScaffold({
  feature,
  live,
  presets,
  resultHint,
}: {
  feature: Feature;
  /** Whether a model credential is configured; a fixture plays when it is not. */
  live: boolean;
  presets: readonly string[];
  resultHint: string;
}) {
  const [preset, setPreset] = useState(presets[0]);

  return (
    <>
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
              onChange={(e) => setPreset(e.target.value)}
            >
              {presets.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </Field>

          <RunButton disabled aria-label="Send to agent">
            Send to agent
          </RunButton>

          <p className="text-[13px] leading-relaxed text-fg-tertiary">
            Every prompt on this site is a preset. There is no free-text box,
            because anyone can run this page and each run spends model tokens.
          </p>
        </PanelBody>
      </Panel>

      <Panel>
        <PanelHeader label="Live session">
          {live ? null : <Badge tone="mock">Mock</Badge>}
        </PanelHeader>
        <PanelBody className="flex-1">
          <EmptyState>{resultHint}</EmptyState>
        </PanelBody>
      </Panel>
    </>
  );
}
