"use client";

import { CapabilityScaffold } from "@/components/features/scaffold";
import type { Feature } from "@/lib/features";

const PRESETS = [
  "Ask the docs specialist which eve directory handles recurring work.",
  "Have the docs specialist summarise how channels differ from connections.",
] as const;

export function SubagentsFeature({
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
      resultHint="Send a preset and the root agent hands the question to a declared subagent. Its child session appears nested here, then the parent answers."
    />
  );
}
