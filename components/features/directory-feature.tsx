"use client";

import { CapabilityScaffold } from "@/components/features/scaffold";
import type { Feature } from "@/lib/features";

const PRESETS = [
  "What can you do?",
  "How is an eve agent laid out on disk?",
  "Walk me through how this demo site is built.",
] as const;

export function DirectoryFeature({ feature }: { feature: Feature }) {
  return (
    <CapabilityScaffold
      feature={feature}
      presets={PRESETS}
      resultHint="Send a preset to start a session. The reply, the session's raw NDJSON events, and the model that answered will appear here."
    />
  );
}
