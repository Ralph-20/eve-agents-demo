"use client";

import { CapabilityScaffold } from "@/components/features/scaffold";
import type { Feature } from "@/lib/features";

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
  return (
    <CapabilityScaffold
      feature={feature}
      live={live}
      presets={PRESETS}
      resultHint="Send a preset, then drop the stream mid-turn and re-attach to the same session. The event list continues without gaps or duplicates."
    />
  );
}
