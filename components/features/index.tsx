import type { Feature, FeatureSlug } from "@/lib/features";
import type { SandboxRuntime } from "@/lib/sandbox-config";
import { ApprovalsFeature } from "@/components/features/approvals-feature";
import { DirectoryFeature } from "@/components/features/directory-feature";
import { DurabilityFeature } from "@/components/features/durability-feature";
import { SandboxFeature } from "@/components/features/sandbox-feature";
import { SubagentsFeature } from "@/components/features/subagents-feature";
import { ToolsFeature } from "@/components/features/tools-feature";

export type FeaturePanelProps = {
  feature: Feature;
  /** False when no model credential is configured: capabilities play fixtures. */
  live: boolean;
  /**
   * What `agent/sandbox.ts` resolved to on this host. Read on the server and
   * passed down, because `/eve/v1/info` reports that a sandbox module exists but
   * not which backend it chose. Only capability 05 uses it.
   */
  sandbox: SandboxRuntime;
};

/**
 * Slug → the two-panel workspace renderer for that capability. One entry per
 * capability rather than config-driven rendering, because each story needs a
 * different shape of controls and a different shape of result: an approval has
 * buttons and a parked clock, a sandbox run has a script and an exit code.
 */
const PANELS: Record<
  FeatureSlug,
  (props: FeaturePanelProps) => React.ReactNode
> = {
  directory: DirectoryFeature,
  tools: ToolsFeature,
  approvals: ApprovalsFeature,
  durability: DurabilityFeature,
  sandbox: SandboxFeature,
  subagents: SubagentsFeature,
};

export function FeaturePanels({ feature, live, sandbox }: FeaturePanelProps) {
  const Panels = PANELS[feature.slug];
  return <Panels feature={feature} live={live} sandbox={sandbox} />;
}
