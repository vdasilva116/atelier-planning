"use client";

import { Icon } from "@/components/icons";
import { Button, Card, cx } from "@/components/ui";
import { formatDay, formatKey } from "@/lib/dates";
import { colorVar } from "../colors";
import { type Occurrence, onDay } from "../occurrences";
import { EventList } from "./event-list";

const MAX_DOTS = 3;

/** Semaine sur téléphone : sept jours à toucher, et le détail du jour choisi. */
export function WeekStrip({
  days,
  day,
  today,
  occurrences,
  onPick,
  onOpen,
  onAdd,
}: {
  days: string[];
  day: string;
  today: string;
  occurrences: Occurrence[];
  onPick: (day: string) => void;
  onOpen: (o: Occurrence) => void;
  onAdd?: () => void;
}) {
  const list = onDay(occurrences, day);
  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label="Jours de la semaine"
        className="border-line bg-surface-raised grid grid-cols-7 gap-0.5 rounded-lg border p-1.5"
      >
        {days.map((d) => {
          const events = onDay(occurrences, d);
          const active = d === day;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={active}
              aria-label={`${formatDay(d)}, ${events.length || "aucun"} événement${events.length > 1 ? "s" : ""}`}
              onClick={() => onPick(d)}
              className={cx(
                "flex h-18 flex-col items-center justify-center rounded-md transition",
                active && "bg-accent text-accent-ink",
              )}
            >
              <span className={cx("text-[11px]", !active && "text-ink-muted")}>
                {formatKey(d, { weekday: "short" }).replace(".", "")}
              </span>
              <span
                className={cx(
                  "font-display text-xl leading-tight font-semibold",
                  d === today && !active && "text-accent",
                )}
              >
                {Number(d.slice(8))}
              </span>
              <span className="mt-1 flex h-1.5 gap-0.5">
                {events.slice(0, MAX_DOTS).map((o) => (
                  <span
                    key={o.key}
                    className="size-1.5 rounded-full"
                    style={{ background: active ? "currentColor" : colorVar(o.color) }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <section aria-live="polite" className="space-y-3">
        <h2 className="text-xl font-semibold first-letter:uppercase">{dayTitle(day, today)}</h2>
        {list.length ? (
          <EventList day={day} occurrences={list} onOpen={onOpen} />
        ) : (
          <Card className="flex items-center justify-between gap-3 p-4!">
            <p className="text-ink-muted text-sm">Rien de prévu</p>
            {onAdd && (
              <Button type="button" variant="ghost" className="h-9 px-3" onClick={onAdd}>
                <Icon name="plus" className="size-4" /> Ajouter
              </Button>
            )}
          </Card>
        )}
      </section>
    </div>
  );
}

const dayTitle = (day: string, today: string) =>
  day === today
    ? `Aujourd’hui, ${formatKey(day, { day: "numeric", month: "long" })}`
    : formatDay(day);
