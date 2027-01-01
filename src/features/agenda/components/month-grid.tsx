"use client";

import Link from "next/link";
import { cx } from "@/components/ui";
import { formatKey, monthGrid, monthOf } from "@/lib/dates";
import { colorVar } from "../colors";
import { fullTitle, type Occurrence, onDay } from "../occurrences";
import { tint } from "./time-grid";

const SHOWN = 3;

export function MonthGrid({
  date,
  today,
  occurrences,
  onOpen,
  dayHref,
}: {
  date: string;
  today: string;
  occurrences: Occurrence[];
  onOpen: (o: Occurrence) => void;
  dayHref: (day: string) => string;
}) {
  const days = monthGrid(monthOf(date));
  return (
    <div className="border-line bg-surface-raised overflow-hidden rounded-lg border">
      <div className="border-line text-ink-muted grid grid-cols-7 border-b text-center text-xs">
        {days.slice(0, 7).map((d) => (
          <span key={d} className="py-2">
            {formatKey(d, { weekday: "short" })}
          </span>
        ))}
      </div>
      <div className="bg-line grid grid-cols-7 gap-px">
        {days.map((d) => {
          const list = onDay(occurrences, d);
          const outside = monthOf(d) !== monthOf(date);
          return (
            <div
              key={d}
              className={cx(
                "relative min-h-16 min-w-0 p-1 sm:min-h-28",
                outside ? "bg-surface" : "bg-surface-raised",
              )}
            >
              <Link
                href={dayHref(d)}
                aria-label={`${formatKey(d, { day: "numeric", month: "long" })}, ${list.length} événement${list.length > 1 ? "s" : ""}`}
                className={cx(
                  // Sur téléphone, toute la case ouvre le jour.
                  "flex size-7 items-center justify-center rounded-full text-xs tabular-nums max-sm:after:absolute max-sm:after:inset-0",
                  d === today
                    ? "bg-accent text-accent-ink font-semibold"
                    : outside
                      ? "text-ink-muted"
                      : "hover:bg-surface-sunken",
                )}
              >
                {Number(d.slice(8))}
              </Link>
              <div className="mt-1 flex flex-wrap gap-1 px-1 sm:hidden" aria-hidden="true">
                {list.slice(0, 4).map((o) => (
                  <span
                    key={o.key}
                    className="size-1.5 rounded-full"
                    style={{ background: colorVar(o.color) }}
                  />
                ))}
              </div>
              <div className="mt-1 hidden space-y-1 sm:block">
                {list.slice(0, SHOWN).map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => onOpen(o)}
                    style={tint(o)}
                    className="event-tint block w-full truncate rounded-sm px-1.5 py-0.5 text-left text-xs"
                  >
                    {o.startTime && o.startDate === d && (
                      <span className="text-ink-muted mr-1">{o.startTime}</span>
                    )}
                    {fullTitle(o)}
                  </button>
                ))}
                {list.length > SHOWN && (
                  <Link
                    href={dayHref(d)}
                    className="text-ink-muted hover:text-ink block px-1.5 text-xs"
                  >
                    + {list.length - SHOWN} autre{list.length - SHOWN > 1 ? "s" : ""}
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
