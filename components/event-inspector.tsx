"use client";

import { useState } from "react";
import { Badge, JsonBlock, SubSection } from "@/components/ui";
import { cn } from "@/lib/cn";
import { eventSummary, eventTone, type EveEvent } from "@/lib/eve-events";

const toneText: Record<string, string> = {
  default: "text-fg-secondary",
  success: "text-success",
  blue: "text-blue",
  amber: "text-amber",
  danger: "text-danger",
};

/**
 * The raw NDJSON stream, one row per event, in arrival order.
 *
 * This panel is the product rather than debug output: eve's event vocabulary is
 * the contract a client builds against, so the demo shows the actual wire
 * events instead of a prettified summary of them. Rows expand to the event's
 * full JSON.
 */
export function EventInspector({
  events,
  finalLabel = "Raw JSON · final event",
}: {
  events: readonly EveEvent[];
  finalLabel?: string;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const last = events.at(-1);

  return (
    <>
      <SubSection
        label="Event inspector"
        aside={
          <span className="font-mono text-[10px] text-fg-tertiary">
            {events.length} event{events.length === 1 ? "" : "s"} · NDJSON
          </span>
        }
      >
        <ol className="flex max-h-80 flex-col gap-px overflow-auto rounded-[8px] border border-line bg-line">
          {events.map((event, index) => {
            const tone = eventTone(event.type);
            const summary = eventSummary(event);
            const isOpen = openIndex === index;

            return (
              <li key={index} className="bg-bg-soft">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center gap-3 px-3 py-1.5 text-left transition-colors hover:bg-surface-2"
                >
                  <span className="w-5 shrink-0 font-mono text-[10px] text-fg-tertiary">
                    {String(index).padStart(2, "0")}
                  </span>
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate font-mono text-[12px]",
                      toneText[tone],
                    )}
                  >
                    {event.type}
                  </span>
                  {summary ? (
                    <span className="hidden shrink-0 font-mono text-[10px] text-fg-tertiary sm:inline">
                      {summary}
                    </span>
                  ) : null}
                </button>
                {isOpen ? (
                  <div className="px-3 pb-2.5">
                    <JsonBlock value={event} className="max-h-56" />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </SubSection>

      {last ? (
        <SubSection
          label={finalLabel}
          aside={<Badge tone={eventTone(last.type)}>{last.type}</Badge>}
        >
          <JsonBlock value={last} />
        </SubSection>
      ) : null}
    </>
  );
}
