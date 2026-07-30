"use client";

import { CapabilityScaffold } from "@/components/features/scaffold";
import type { Feature } from "@/lib/features";

const PRESETS = [
  "Publish the release note for this demo.",
  "Delete the demo's staging record.",
] as const;

export function ApprovalsFeature({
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
      resultHint="Send a preset and the turn parks on a gated tool call. Approve or deny it here, and watch how long the pause holds without costing compute."
    />
  );
}
