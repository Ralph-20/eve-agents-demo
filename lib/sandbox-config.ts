/**
 * What `agent/sandbox.ts` configures, mirrored for the UI to display.
 *
 * `/eve/v1/info` reports that a sandbox module exists but not which backend it
 * picked or what resources it asked for, so these values are mirrored here
 * rather than read at runtime. **`agent/sandbox.ts` is the source of truth** —
 * change it and change this, or the metric grid will describe a sandbox that is
 * not the one running. The condition below is the same one that file branches
 * on.
 */

export const SANDBOX_VCPUS = 2;

export type SandboxRuntime = {
  /** Backend name as eve knows it. */
  readonly backend: string;
  /** Null locally: the just-bash backend has no vCPU allocation to report. */
  readonly vcpus: number | null;
  readonly egress: string;
  /** Where that backend actually runs the shell. */
  readonly isolation: string;
};

/** Read on the server, where `process.env.VERCEL` means the same as in the agent. */
export function sandboxRuntime(): SandboxRuntime {
  return process.env.VERCEL
    ? {
        backend: "vercel",
        vcpus: SANDBOX_VCPUS,
        egress: "deny-all",
        isolation: "Firecracker microVM",
      }
    : {
        backend: "just-bash",
        vcpus: null,
        // just-bash has no network isolation to configure; it also has no real
        // network, because it is an interpreter rather than a machine.
        egress: "n/a — no real network",
        isolation: "in-process bash interpreter",
      };
}
