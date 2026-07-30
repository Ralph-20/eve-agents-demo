import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Shared primitives for the two-panel workspace. There is deliberately no
 * free-text input primitive here: this site is public and every prompt that
 * reaches the model is a curated preset, so a `Textarea` has no legitimate use.
 */

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col rounded-[12px] border border-line bg-surface",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PanelHeader({
  label,
  children,
}: {
  label: string;
  children?: ReactNode;
}) {
  return (
    // Wraps because a header can carry several status pills (mock + streaming +
    // waiting) at once, and those must not widen the panel.
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line px-5 py-3.5">
      <span className="label-mono shrink-0">{label}</span>
      {children ? (
        <span className="flex flex-wrap items-center gap-2">{children}</span>
      ) : null}
    </div>
  );
}

export function PanelBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-5 p-5", className)}>
      {children}
    </div>
  );
}

export function DocsLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="rounded-[6px] font-mono text-[11px] text-fg-tertiary transition-colors hover:text-blue"
    >
      Docs →
    </a>
  );
}

export function Field({
  label,
  htmlFor,
  children,
  hint,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="label-mono">
          {label}
        </label>
        {hint ? (
          <span className="font-mono text-[10px] text-fg-tertiary">{hint}</span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

const controlBase =
  "w-full rounded-[8px] border border-line bg-surface-2 px-3 py-2.5 text-[13px] text-fg transition-colors hover:border-line-hover focus:border-focus focus:outline-none";

export function Select(props: React.ComponentProps<"select">) {
  const { className, ...rest } = props;
  return (
    <select
      {...rest}
      className={cn(controlBase, "cursor-pointer font-mono", className)}
    />
  );
}

export function RunButton({
  pending,
  pendingLabel = "Running…",
  children,
  className,
  ...rest
}: React.ComponentProps<"button"> & {
  pending?: boolean;
  pendingLabel?: string;
}) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || pending}
      className={cn(
        "flex w-full items-center justify-center gap-2 rounded-[8px] border border-line-hover bg-fg px-4 py-2.5 text-[13px] font-medium text-bg transition-colors",
        "hover:bg-white disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-2 disabled:text-fg-tertiary",
        className,
      )}
    >
      {pending ? (
        <>
          <Spinner />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/** Secondary action: approve/deny, re-attach, reset. */
export function GhostButton({
  pending,
  pendingLabel = "Running…",
  tone = "default",
  children,
  className,
  ...rest
}: React.ComponentProps<"button"> & {
  pending?: boolean;
  pendingLabel?: string;
  tone?: "default" | "success" | "danger";
}) {
  const tones: Record<string, string> = {
    default: "border-line text-fg hover:border-line-hover",
    success: "border-success/40 text-success hover:border-success/70",
    danger: "border-danger/40 text-danger hover:border-danger/70",
  };
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || pending}
      className={cn(
        "flex w-full items-center justify-center gap-2 rounded-[8px] border bg-surface-2 px-4 py-2.5 text-[13px] font-medium transition-colors",
        tones[tone],
        "disabled:cursor-not-allowed disabled:text-fg-tertiary",
        className,
      )}
    >
      {pending ? (
        <>
          <Spinner />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-60",
        className,
      )}
    />
  );
}

export function CodeBox({
  code,
  label,
  wrap = false,
}: {
  code: string;
  /** What file or module this snippet is, e.g. `agent/tools/get_demo_metrics.ts`. */
  label: string;
  /** Soft-wrap long lines instead of scrolling. Nobody scrolls a code block
   *  during a live demo, so use this where a snippet cannot be kept short. */
  wrap?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col rounded-[8px] border border-line bg-bg-soft">
      <div className="flex items-center justify-between gap-3 border-b border-line px-3 py-2">
        <span className="label-mono min-w-0 truncate">{label}</span>
        <span className="shrink-0 font-mono text-[10px] text-fg-tertiary">
          read-only
        </span>
      </div>
      <pre
        className={cn(
          "mono-13 px-3 py-3 text-fg-secondary",
          wrap ? "whitespace-pre-wrap break-words" : "overflow-x-auto",
        )}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export type Metric = {
  label: string;
  value: string;
  tone?: "default" | "success" | "blue" | "amber" | "danger";
};

const metricTone: Record<NonNullable<Metric["tone"]>, string> = {
  default: "text-fg",
  success: "text-success",
  blue: "text-blue",
  amber: "text-amber",
  danger: "text-danger",
};

export function MetricGrid({ metrics }: { metrics: Metric[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border border-line bg-line sm:grid-cols-4">
      {metrics.map((m) => (
        <div key={m.label} className="min-w-0 bg-surface-2 px-3 py-3">
          <dt className="label-mono">{m.label}</dt>
          <dd
            className={cn(
              "mono-13 mt-1.5 truncate",
              metricTone[m.tone ?? "default"],
            )}
            title={m.value}
          >
            {m.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function WhatThisShows({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[8px] border border-line bg-bg-soft px-4 py-3.5">
      <span className="label-mono">What this shows</span>
      <p className="mt-1.5 text-[13px] leading-relaxed text-fg-secondary">
        {children}
      </p>
    </div>
  );
}

export function SubSection({
  label,
  children,
  aside,
}: {
  label: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <span className="label-mono">{label}</span>
        {aside}
      </div>
      {children}
    </div>
  );
}

export function JsonBlock({
  value,
  className,
}: {
  value: unknown;
  className?: string;
}) {
  return (
    <pre
      className={cn(
        "mono-13 max-h-72 overflow-auto rounded-[8px] border border-line bg-bg-soft px-3 py-3 text-fg-secondary",
        className,
      )}
    >
      <code>{JSON.stringify(value, null, 2)}</code>
    </pre>
  );
}

export function Badge({
  tone = "default",
  children,
}: {
  tone?: "default" | "mock" | "success" | "amber" | "danger" | "blue";
  children: ReactNode;
}) {
  const tones: Record<string, string> = {
    default: "border-line text-fg-tertiary",
    mock: "border-amber/40 bg-amber/10 text-amber",
    success: "border-success/40 bg-success/10 text-success",
    amber: "border-amber/40 bg-amber/10 text-amber",
    danger: "border-danger/40 bg-danger/10 text-danger",
    blue: "border-blue/40 bg-blue/10 text-blue",
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.09em] uppercase",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function ErrorBox({
  message,
  title = "Request failed",
}: {
  message: string;
  title?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-[8px] border border-danger/40 bg-danger/8 px-4 py-3.5"
    >
      <span className="label-mono text-danger">{title}</span>
      <p className="mono-13 mt-1.5 break-words text-danger">{message}</p>
    </div>
  );
}

/** Amber, non-fatal: rate limited, mock mode, or waiting on a human. */
export function Notice({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className="rounded-[8px] border border-amber/40 bg-amber/8 px-4 py-3.5"
    >
      <span className="label-mono text-amber">{label}</span>
      <p className="mt-1.5 text-[13px] leading-relaxed text-amber">
        {children}
      </p>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center rounded-[8px] border border-dashed border-line px-6 py-14 text-center">
      <p className="max-w-xs text-[13px] leading-relaxed text-fg-tertiary">
        {children}
      </p>
    </div>
  );
}

/** One entry in a step/event list: numbered, tone-coded, mono body. */
export function StepRow({
  index,
  title,
  tone = "default",
  aside,
  children,
}: {
  index: number | string;
  title: ReactNode;
  tone?: "default" | "success" | "blue" | "amber" | "danger";
  aside?: ReactNode;
  children?: ReactNode;
}) {
  const border: Record<string, string> = {
    default: "border-line",
    success: "border-success/35",
    blue: "border-blue/35",
    amber: "border-amber/35",
    danger: "border-danger/35",
  };
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-[8px] border bg-bg-soft px-3.5 py-3",
        border[tone],
      )}
    >
      {/* Wraps rather than overflows: a row can carry two status pills, and
          `truncate` on the title needs min-w-0 or nowrap text sets the row's
          minimum width to the full string. Below sm the title takes its own
          line so the pills never push the row past the viewport. */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <span className="flex min-w-0 basis-full items-center gap-2 sm:basis-auto">
          <span className="shrink-0 font-mono text-[10px] text-fg-tertiary">
            {typeof index === "number" ? String(index).padStart(2, "0") : index}
          </span>
          <span className="min-w-0 truncate text-[13px] font-medium">
            {title}
          </span>
        </span>
        {aside ? (
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            {aside}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

/** stdout/stderr, tool output, or a streamed reply: preformatted, wraps, scrolls. */
export function LogBlock({
  text,
  tone = "default",
  streaming = false,
  className,
}: {
  text: string;
  tone?: "default" | "danger" | "secondary";
  /** Appends a blinking caret to mark output that is still arriving. */
  streaming?: boolean;
  className?: string;
}) {
  const tones: Record<string, string> = {
    default: "text-fg",
    secondary: "text-fg-secondary",
    danger: "text-danger",
  };
  return (
    <pre
      className={cn(
        "mono-13 max-h-72 overflow-auto rounded-[8px] border border-line bg-bg-soft px-3 py-2.5 whitespace-pre-wrap",
        tones[tone],
        className,
      )}
    >
      <code>{text}</code>
      {streaming ? <span aria-hidden className="stream-caret" /> : null}
    </pre>
  );
}
