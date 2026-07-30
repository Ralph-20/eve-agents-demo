"use client";

import { useCallback, useState } from "react";
import { ControlPanel, ResultPanel } from "@/components/features/workspace";
import {
  Badge,
  LogBlock,
  StepRow,
  SubSection,
  type Metric,
} from "@/components/ui";
import { SANDBOX_TS } from "@/lib/agent-source";
import { projectRun, type ActionRecord } from "@/lib/eve-events";
import type { Feature } from "@/lib/features";
import { mockSandboxRun } from "@/lib/mock";
import type { SandboxRuntime } from "@/lib/sandbox-config";
import { useAgentRun } from "@/lib/use-agent-run";

const PRESETS = [
  "Write a script that sums the first 50 primes, save it as /workspace/primes.sh, run it, and tell me the result.",
  "Write a script that counts the sandbox’s environment variables, save it as /workspace/env_count.sh, run it, and report what you find.",
] as const;

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * The script the model wrote, and how it wrote it.
 *
 * The instructions ask for `write_file`, because that gives the create step its
 * own row to look at. A model may still fold the file into the shell command as
 * a heredoc — it is a reasonable thing to do and it produces the same file — so
 * the script is recovered from there rather than leaving the panel empty. The
 * `via` field is reported in the UI so the label never misdescribes what
 * happened.
 */
function writtenFile(
  actions: readonly ActionRecord[],
): { path: string; content: string; via: "write_file" | "bash heredoc" } | null {
  const call = actions.find(
    (action) => action.request.toolName === "write_file",
  );
  if (call) {
    const input = call.request.input;
    return {
      path:
        typeof input.filePath === "string" ? input.filePath : "(unknown path)",
      content: typeof input.content === "string" ? input.content : "",
      via: "write_file",
    };
  }

  const shell = actions.find((action) => action.request.toolName === "bash");
  const command =
    typeof shell?.request.input.command === "string"
      ? shell.request.input.command
      : "";
  // cat > path << 'EOF' … EOF, with or without quotes around the delimiter.
  const heredoc = command.match(
    /(?:cat|tee)\s*>\s*(\S+)\s*<<-?\s*['"]?(\w+)['"]?\r?\n([\s\S]*?)\r?\n\2/,
  );
  if (!heredoc) return null;

  return { path: heredoc[1], content: heredoc[3], via: "bash heredoc" };
}

/** The command and its real result, from `bash`. */
function shellRun(actions: readonly ActionRecord[]) {
  const call = actions.find((action) => action.request.toolName === "bash");
  if (!call) return null;
  const output = asRecord(call.output);
  return {
    command:
      typeof call.request.input.command === "string"
        ? call.request.input.command
        : "",
    settled: call.status !== "pending",
    stdout: typeof output.stdout === "string" ? output.stdout : "",
    stderr: typeof output.stderr === "string" ? output.stderr : "",
    exitCode: typeof output.exitCode === "number" ? output.exitCode : null,
  };
}

export function SandboxFeature({
  feature,
  live,
  sandbox,
}: {
  feature: Feature;
  live: boolean;
  sandbox: SandboxRuntime;
}) {
  const [preset, setPreset] = useState<string>(PRESETS[0]);
  const { run, start } = useAgentRun({
    live,
    mockFrames: useCallback((value: string) => mockSandboxRun(value), []),
  });

  const projection = projectRun(run.events);
  const pending = run.status === "starting" || run.status === "streaming";
  const file = writtenFile(projection.actions);
  const shell = shellRun(projection.actions);
  /** Only the hosted backend is an isolation boundary; see the takeaway below. */
  const hosted = sandbox.backend === "vercel";

  const metrics: Metric[] = [
    { label: "Backend", value: sandbox.backend, tone: "blue" },
    {
      label: "vCPUs",
      value: sandbox.vcpus === null ? "n/a" : String(sandbox.vcpus),
    },
    { label: "Egress", value: sandbox.egress },
    {
      label: "Exit code",
      value:
        shell?.exitCode === null || shell?.exitCode === undefined
          ? "—"
          : String(shell.exitCode),
      tone:
        shell?.exitCode === undefined || shell?.exitCode === null
          ? "default"
          : shell.exitCode === 0
            ? "success"
            : "danger",
    },
  ];

  return (
    <>
      <ControlPanel
        feature={feature}
        presets={PRESETS}
        preset={preset}
        onPresetChange={setPreset}
        pending={pending}
        onRun={() => void start(preset)}
        snippet={SANDBOX_TS}
        snippetLabel="agent/sandbox.ts"
      />

      <ResultPanel
        run={run}
        projection={projection}
        metrics={metrics}
        statusBadges={<Badge>{sandbox.isolation}</Badge>}
        emptyHint="Send a preset. The agent will write a script with write_file and run it with bash — both of which go through the sandbox rather than this app's own code."
        takeaway={
          // The isolation claim is only true of the hosted backend, so it is
          // only made when that is the backend actually running. just-bash is
          // an interpreter inside this process: saying otherwise would be the
          // exact overclaim this tab exists to argue against.
          hosted ? (
            <>
              The model wrote that script and this app ran it, but not in this
              app&rsquo;s own process. The built-in{" "}
              <span className="font-mono text-[12px]">write_file</span> and{" "}
              <span className="font-mono text-[12px]">bash</span> tools proxy into
              the sandbox configured in{" "}
              <span className="font-mono text-[12px]">agent/sandbox.ts</span>:
              here, a Firecracker microVM on Vercel Sandbox with 2 vCPUs. It holds
              none of this application&rsquo;s environment — no gateway
              credential, no OIDC token — and offers no route back into the app
              runtime. Its egress is set to{" "}
              <span className="font-mono text-[12px]">deny-all</span>, which is
              configured rather than inherited: eve&rsquo;s default network policy
              is allow-all.
            </>
          ) : (
            <>
              The built-in{" "}
              <span className="font-mono text-[12px]">write_file</span> and{" "}
              <span className="font-mono text-[12px]">bash</span> tools went
              through the sandbox configured in{" "}
              <span className="font-mono text-[12px]">agent/sandbox.ts</span>{" "}
              rather than through this page&rsquo;s own code — but be exact about
              what that means on this run. The backend here is{" "}
              <span className="font-mono text-[12px]">just-bash</span>, an
              interpreter running <em>inside</em> this process against a virtual
              filesystem, with no real binaries and no network isolation. It is a
              convenience for local development, not a security boundary, and the
              vCPU and egress settings do not apply to it. Deployed, the same
              agent files run on Vercel Sandbox instead: a Firecracker microVM
              with 2 vCPUs, holding none of this application&rsquo;s environment
              and no route back into the app runtime, with egress set to{" "}
              <span className="font-mono text-[12px]">deny-all</span> — which is
              configured rather than inherited, since eve&rsquo;s default network
              policy is allow-all. The backend changes; the agent doesn&rsquo;t.
            </>
          )
        }
      >
        {file ? (
          <SubSection
            label="The script the model wrote"
            aside={
              <span className="font-mono text-[10px] text-fg-tertiary">
                {file.via} · {file.path}
              </span>
            }
          >
            <LogBlock text={file.content} tone="secondary" />
          </SubSection>
        ) : null}

        {shell ? (
          <SubSection label="Shell run">
            <StepRow
              index="$"
              tone={
                !shell.settled
                  ? "blue"
                  : shell.exitCode === 0
                    ? "success"
                    : "danger"
              }
              title={<span className="font-mono text-[13px]">{shell.command}</span>}
              aside={
                shell.settled ? (
                  <Badge tone={shell.exitCode === 0 ? "success" : "danger"}>
                    exit {shell.exitCode}
                  </Badge>
                ) : (
                  <Badge tone="blue">Running</Badge>
                )
              }
            >
              <LogBlock
                text={
                  shell.stdout.length > 0
                    ? shell.stdout
                    : shell.settled
                      ? "(no stdout)"
                      : ""
                }
                tone={shell.stdout.length > 0 ? "default" : "secondary"}
                streaming={!shell.settled}
              />
              {shell.stderr.length > 0 ? (
                <LogBlock text={shell.stderr} tone="danger" />
              ) : null}
            </StepRow>
          </SubSection>
        ) : null}
      </ResultPanel>
    </>
  );
}
