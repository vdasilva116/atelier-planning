"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useRef } from "react";
import { Icon } from "@/components/icons";
import { cx } from "@/components/ui";
import { formatKey, toMinutes } from "@/lib/dates";
import { colorVar } from "../colors";
import { fullTitle, layoutDay, type Occurrence, onDay, timeLabel } from "../occurrences";
import type { Draft } from "./event-dialog";

const HOUR = 48; // hauteur d'une heure, en pixels
const hours = Array.from({ length: 24 }, (_, h) => h);

export const tint = (o: Occurrence) => ({ "--tint": colorVar(o.color) }) as CSSProperties;

/** Grille horaire d'un ou plusieurs jours. */
export function TimeGrid({
  days,
  today,
  now,
  occurrences,
  onOpen,
  onCreate,
  dayHref,
}: {
  days: string[];
  today: string;
  now: string;
  occurrences: Occurrence[];
  onOpen: (o: Occurrence) => void;
  onCreate?: (draft: Draft) => void;
  dayHref: (day: string) => string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // On arrive sur le matin plutôt que sur minuit.
    if (scroller.current) scroller.current.scrollTop = 7 * HOUR;
  }, []);
  const columns = { gridTemplateColumns: `3rem repeat(${days.length}, minmax(0, 1fr))` };
  const hasAllDay = days.some((d) => onDay(occurrences, d).some((o) => !o.startTime));

  return (
    <div className="border-line bg-surface-raised overflow-hidden rounded-lg border">
      <div
        ref={scroller}
        className="relative max-h-[70dvh] overflow-y-auto"
        tabIndex={0}
        role="region"
        aria-label="Grille horaire"
      >
        <div className="bg-surface-raised border-line sticky top-0 z-10 border-b">
          <div className="grid" style={columns}>
            <span />
            {days.map((d) => (
              <Link
                key={d}
                href={dayHref(d)}
                className={cx(
                  "hover:bg-surface-sunken py-2 text-center text-xs",
                  d === today ? "text-accent font-semibold" : "text-ink-muted",
                )}
              >
                {formatKey(d, { weekday: "short" })}
                <span className="font-display block text-lg leading-tight font-semibold">
                  {formatKey(d, { day: "numeric" })}
                </span>
              </Link>
            ))}
          </div>
          {hasAllDay && (
            <div className="border-line grid border-t py-1" style={columns}>
              <span />
              {days.map((d) => (
                <div key={d} className="min-w-0 space-y-1 px-0.5">
                  {onDay(occurrences, d)
                    .filter((o) => !o.startTime)
                    .map((o) => (
                      <button
                        key={o.key}
                        type="button"
                        onClick={() => onOpen(o)}
                        style={tint(o)}
                        className="event-tint block w-full truncate rounded-sm px-1.5 py-0.5 text-left text-xs font-semibold"
                      >
                        {fullTitle(o)}
                      </button>
                    ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid" style={columns}>
          <div className="relative" style={{ height: 24 * HOUR }}>
            {hours.slice(1).map((h) => (
              <span
                key={h}
                className="text-ink-muted absolute right-2 -translate-y-1/2 text-[11px] tabular-nums"
                style={{ top: h * HOUR }}
              >
                {h}:00
              </span>
            ))}
          </div>
          {days.map((d) => (
            <div
              key={d}
              className="border-line relative border-l"
              style={{
                height: 24 * HOUR,
                backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px)",
                backgroundSize: `100% ${HOUR}px`,
              }}
              onClick={(e) => {
                if (!onCreate || e.target !== e.currentTarget) return;
                const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                const h = Math.min(23, Math.max(0, Math.floor(y / HOUR)));
                onCreate({ date: d, time: `${String(h).padStart(2, "0")}:00` });
              }}
            >
              {d === today && (
                <div
                  className="bg-danger pointer-events-none absolute inset-x-0 z-[1] h-0.5"
                  style={{ top: (toMinutes(now) / 60) * HOUR }}
                />
              )}
              {layoutDay(occurrences, d).map(({ item: o, top, end, column, columns: n }) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => onOpen(o)}
                  className="event-tint absolute flex flex-col justify-start overflow-hidden rounded-sm px-1.5 py-0.5 text-left text-xs leading-tight"
                  style={{
                    ...tint(o),
                    top: (top / 60) * HOUR + 1,
                    height: ((end - top) / 60) * HOUR - 2,
                    left: `calc(${(column / n) * 100}% + 1px)`,
                    width: `calc(${100 / n}% - 2px)`,
                  }}
                >
                  <span className="block font-semibold break-words">
                    {o.isPrivate && !o.busy && (
                      <Icon name="lock" className="mr-1 inline size-3 align-[-1px]" />
                    )}
                    {fullTitle(o)}
                  </span>
                  {end - top >= 45 && (
                    <span className="text-ink-muted block">{timeLabel(o, d)}</span>
                  )}
                  {end - top >= 75 && o.location && (
                    <span className="text-ink-muted block truncate">{o.location}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
