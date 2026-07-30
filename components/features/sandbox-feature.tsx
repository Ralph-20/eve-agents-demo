"use client";

import { CapabilityScaffold } from "@/components/features/scaffold";
import type { Feature } from "@/lib/features";

const PRESETS = [
  "Write a script that sums the first 50 primes, run it, and tell me the result.",
  "Write a script that prints the sandbox's environment variable count, run it, and report what you find.",
] as const;

export function SandboxFeature({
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
      resultHint="Send a preset and the agent writes a file and runs it. The script it wrote, the real stdout, and the exit code appear here."
    />
  );
}
