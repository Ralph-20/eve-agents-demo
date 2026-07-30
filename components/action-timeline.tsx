"use client";

import { Badge, JsonBlock, LogBlock, StepRow, SubSection } from "@/components/ui";
import type { ActionRecord } from "@/lib/eve-events";

const KIND_LABEL: Record<string, string> = {
  "tool-call": "tool",
  "load-skill": "skill",
  "subagent-call": "subagent",
  "remote-agent-call": "remote agent",
};

function actionName(action: ActionRecord): string {
  const { request } = action;
  return (
    request.toolName ??
    request.subagentName ??
    request.name ??
    (request.kind === "load-skill" ? "load_skill" : request.kind)
  );
}

function statusBadge(action: ActionRecord) {
  switch (action.status) {
    case "pending":
      return <Badge tone="blue">Running</Badge>;
    case "completed":
      return <Badge tone="success">Returned</Badge>;
    case "failed":
      return <Badge tone="danger">Failed</Badge>;
    case "rejected":
      return <Badge tone="danger">Denied</Badge>;
  }
}

function tone(action: ActionRecord): "blue" | "success" | "danger" {
  if (action.status === "completed") return "success";
  if (action.status === "failed" || action.status === "rejected") {
    return "danger";
  }
  return "blue";
}

/**
 * Actions the model requested, each paired with what came back.
 *
 * Rendered as discrete rows rather than folded into the prose on purpose: the
 * input is the model's decision, the output is your code's answer, and the point
 * of the panel is that those are two different things by two different authors.
 */
export function ActionTimeline({
  actions,
  label = "Tool calls",
}: {
  actions: readonly ActionRecord[];
  label?: string;
}) {
  if (actions.length === 0) return null;

  return (
    <SubSection
      label={label}
      aside={
        <span className="font-mono text-[10px] text-fg-tertiary">
          actions.requested → action.result
        </span>
      }
    >
      <div className="flex flex-col gap-2">
        {actions.map((action, index) => (
          <StepRow
            key={action.request.callId}
            index={index + 1}
            tone={tone(action)}
            title={
              <span className="font-mono text-[13px]">{actionName(action)}</span>
            }
            aside={
              <>
                <Badge>{KIND_LABEL[action.request.kind] ?? action.request.kind}</Badge>
                {statusBadge(action)}
              </>
            }
          >
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-1">
                <span className="label-mono">Input the model chose</span>
                <JsonBlock value={action.request.input} className="max-h-40" />
              </div>

              {action.status !== "pending" ? (
                <div className="flex flex-col gap-1">
                  <span className="label-mono">
                    {action.status === "rejected"
                      ? "Denied — the tool never ran"
                      : "Output your code returned"}
                  </span>
                  {action.error ? (
                    <LogBlock
                      text={`${action.error.code}: ${action.error.message}`}
                      tone="danger"
                    />
                  ) : typeof action.output === "string" ? (
                    <LogBlock
                      text={action.output}
                      tone="secondary"
                      className="max-h-40"
                    />
                  ) : (
                    <JsonBlock value={action.output ?? null} className="max-h-48" />
                  )}
                </div>
              ) : null}
            </div>
          </StepRow>
        ))}
      </div>
    </SubSection>
  );
}
