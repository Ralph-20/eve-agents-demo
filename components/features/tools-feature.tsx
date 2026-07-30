"use client";

import { CapabilityScaffold } from "@/components/features/scaffold";
import type { Feature } from "@/lib/features";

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
  return (
    <CapabilityScaffold
      feature={feature}
      live={live}
      presets={PRESETS}
      resultHint="Send a preset and the tool call appears here as discrete events: the typed input the model chose, then the output your code returned."
    />
  );
}
