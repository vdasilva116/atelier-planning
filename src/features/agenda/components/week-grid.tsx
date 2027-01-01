"use client";

import Link from "next/link";
import { cx } from "@/components/ui";
import { formatKey, toMinutes } from "@/lib/dates";
import { fullTitle, layoutDay, type Occurrence, onDay, timeLabel } from "../occurrences";
import type { Draft } from "./event-dialog";
import { tint } from "./time-grid";

const HOUR = 42;
const columns = { gridTemplateColumns: "1.5rem repeat(7, minmax(0, 1fr))" };
const small =
  "event-tint block w-full overflow-hidden rounded-sm border-l-2! px-0.5 text-left text-[10px] leading-[1.15] font-semibold hyphens-auto [overflow-wrap:anywhere]";

/** Sur téléphone : toute la semaine d'un coup d'œil, façon emploi du temps. */
export function WeekGrid({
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
  const week = days.map((day) => ({
    day,
    allDay: onDay(occurrences, day).filter((o) => !o.startTime),
    blocks: layoutDay(occurrences, day),
  }));
  // De 8 h à 20 h, ou plus large si un événement dépasse.
  const blocks = week.flatMap((d) => d.blocks);
  const first = Math.floor(Math.min(8 * 60, ...blocks.map((b) => b.top)) / 60);
  const last = Math.ceil(Math.max(20 * 60, ...blocks.map((b) => b.end)) / 60);
  const height = (last - first) * HOUR;
  const y = (minutes: number) => (minutes / 60 - first) * HOUR;
  const nowY = y(toMinutes(now));
  const label = (o: Occurrence, day: string) => `${fullTitle(o)}, ${timeLabel(o, day)}`;

  return (
    <div className="border-line bg-surface-raised -mx-2 overflow-hidden rounded-lg border">
      <div className="border-line grid border-b" style={columns}>
        <span />
        {days.map((d) => (
          <Link
            key={d}
            href={dayHref(d)}
            aria-label={formatKey(d, { weekday: "long", day: "numeric", month: "long" })}
            className={cx(
              "py-1.5 text-center text-[11px]",
              d === today ? "text-accent font-semibold" : "text-ink-muted",
            )}
          >
            {formatKey(d, { weekday: "short" }).replace(".", "")}
            <span
              className={cx(
                "font-display mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-base font-semibold",
                d === today && "bg-accent text-accent-ink",
              )}
            >
              {Number(d.slice(8))}
            </span>
          </Link>
        ))}
      </div>
      {week.some((d) => d.allDay.length > 0) && (
        <div className="border-line grid border-b py-1" style={columns}>
          <span />
          {week.map(({ day, allDay }) => (
            <div key={day} className="min-w-0 space-y-0.5 px-px">
              {allDay.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => onOpen(o)}
                  aria-label={label(o, day)}
                  style={tint(o)}
                  className={cx(small, "max-h-9 min-h-5 py-0.5")}
                >
                  {o.title}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="grid" style={columns}>
        <div className="relative" style={{ height }}>
          {Array.from({ length: last - first - 1 }, (_, i) => first + i + 1).map((h) => (
            <span
              key={h}
              className="text-ink-muted absolute right-1 -translate-y-1/2 text-[10px] tabular-nums"
              style={{ top: y(h * 60) }}
            >
              {h}
            </span>
          ))}
        </div>
        {week.map(({ day, blocks: list }) => (
          <div
            key={day}
            className={cx("border-line relative border-l", day === today && "bg-accent-soft/40")}
            style={{
              height,
              backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px)",
              backgroundSize: `100% ${HOUR}px`,
            }}
            onClick={(e) => {
              if (!onCreate || e.target !== e.currentTarget) return;
              const top = e.clientY - e.currentTarget.getBoundingClientRect().top;
              const h = Math.min(23, Math.max(0, first + Math.floor(top / HOUR)));
              onCreate({ date: day, time: `${String(h).padStart(2, "0")}:00` });
            }}
          >
            {day === today && nowY >= 0 && nowY <= height && (
              <div
                className="bg-danger pointer-events-none absolute inset-x-0 z-[1] h-0.5"
                style={{ top: nowY }}
              />
            )}
            {list.map(({ item: o, top, end, column, columns: n }) => (
              <button
                key={o.key}
                type="button"
                onClick={() => onOpen(o)}
                aria-label={label(o, day)}
                className={cx(small, "absolute flex flex-col justify-start py-0.5")}
                style={{
                  ...tint(o),
                  top: y(top) + 1,
                  height: y(end) - y(top) - 1,
                  left: `calc(${(column / n) * 100}% + 1px)`,
                  width: `calc(${100 / n}% - 1px)`,
                }}
              >
                {/* Deux événements côte à côte : trop étroit, le titre s'écrit à la verticale. */}
                <span
                  className={cx(
                    "block w-full",
                    n > 1 && end - top >= 60 && "h-full [writing-mode:vertical-rl]",
                  )}
                >
                  {o.title}
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
