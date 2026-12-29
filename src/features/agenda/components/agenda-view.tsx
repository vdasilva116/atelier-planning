"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import { Button, chipClass, cx } from "@/components/ui";
import {
  addDays,
  addMonths,
  dayInMonth,
  formatDay,
  formatKey,
  formatMonth,
  monthOf,
  weekKeys,
} from "@/lib/dates";
import { type Occurrence, onDay } from "../occurrences";
import type { CalendarInfo } from "../queries";
import type { AgendaMode } from "../range";
import { CalendarPanel, MAIN } from "./calendar-panel";
import { type Draft, EventDetails, EventDialog } from "./event-dialog";
import { EventList } from "./event-list";
import { MonthGrid } from "./month-grid";
import { TimeGrid } from "./time-grid";

const modes: { value: AgendaMode; label: string }[] = [
  { value: "jour", label: "Jour" },
  { value: "semaine", label: "Semaine" },
  { value: "mois", label: "Mois" },
];

/** Agendas masqués : un réglage de cet appareil, gardé dans le navigateur. */
const HIDDEN_KEY = "agendas-masques";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}
function useHidden() {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(HIDDEN_KEY) ?? "",
    () => "",
  );
  const hidden = useMemo(() => new Set(raw.split(",").filter(Boolean)), [raw]);
  const toggle = (id: string) => {
    const next = new Set(hidden);
    if (!next.delete(id)) next.add(id);
    localStorage.setItem(HIDDEN_KEY, [...next].join(","));
    window.dispatchEvent(new Event("storage"));
  };
  return { hidden, toggle };
}

export function AgendaView({
  slug,
  mode,
  date,
  today,
  now,
  occurrences,
  calendars,
  canEdit,
  isOwner,
}: {
  slug: string;
  mode: AgendaMode;
  date: string;
  today: string;
  now: string;
  occurrences: Occurrence[];
  calendars: CalendarInfo[];
  canEdit: boolean;
  isOwner: boolean;
}) {
  const [open, setOpen] = useState<Occurrence | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const { hidden, toggle } = useHidden();
  // « Agenda principal » se masque séparément pour chaque planner.
  const mainId = slug === "moi" ? MAIN : `${MAIN}-${slug}`;
  const hiddenHere = new Set(hidden);
  hiddenHere.delete(MAIN);
  if (hidden.has(mainId)) hiddenHere.add(MAIN);
  const visible = occurrences.filter((o) => o.busy || !hiddenHere.has(o.calendarId ?? MAIN));

  const href = (m: AgendaMode, d: string) => `/planner/${slug}/agenda?vue=${m}&date=${d}`;
  const dayHref = (d: string) => href("jour", d);
  const move = (n: number) =>
    mode === "mois"
      ? dayInMonth(addMonths(monthOf(date), n), Number(date.slice(8)))
      : addDays(date, mode === "jour" ? n : 7 * n);
  const week = weekKeys(date);
  const title =
    mode === "jour"
      ? formatDay(date)
      : mode === "mois"
        ? formatMonth(monthOf(date))
        : `${formatKey(week[0], { day: "numeric", month: "short" })} – ${formatKey(week[6], { day: "numeric", month: "short", year: "numeric" })}`;

  const create = canEdit ? setDraft : undefined;
  const newDate = mode !== "jour" && week.includes(today) ? today : date;
  const nextHour = `${String(Math.min(23, Number(now.slice(0, 2)) + 1)).padStart(2, "0")}:00`;
  const arrow =
    "border-line bg-surface-raised hover:bg-surface-sunken flex size-10 items-center justify-center rounded-md border";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold first-letter:uppercase max-sm:w-full sm:mr-auto sm:text-3xl">
          {title}
        </h1>
        <div className="flex items-center gap-2">
          <Link href={href(mode, move(-1))} className={arrow} aria-label="Précédent">
            <Icon name="left" />
          </Link>
          <Link href={href(mode, today)} className={chipClass(false, "max-sm:px-3")}>
            Aujourd’hui
          </Link>
          <Link href={href(mode, move(1))} className={arrow} aria-label="Suivant">
            <Icon name="right" />
          </Link>
        </div>
        {canEdit && (
          <Button
            type="button"
            className="h-10 max-sm:ml-auto max-sm:px-3"
            aria-label="Ajouter un événement"
            onClick={() =>
              setDraft({ date: newDate, time: newDate === today ? nextHour : "09:00" })
            }
          >
            <Icon name="plus" className="size-4" />
            <span className="max-sm:sr-only">Événement</span>
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <CalendarPanel
          calendars={calendars}
          hidden={hiddenHere}
          onToggle={(id) => toggle(id === MAIN ? mainId : id)}
          isOwner={isOwner}
        />
        <div className="flex gap-2">
          {modes.map((m) => (
            <Link
              key={m.value}
              href={href(m.value, date)}
              aria-current={mode === m.value ? "true" : undefined}
              className={chipClass(mode === m.value)}
            >
              {m.label}
            </Link>
          ))}
        </div>
      </div>

      {mode === "mois" && (
        <MonthGrid
          date={date}
          today={today}
          occurrences={visible}
          onOpen={setOpen}
          dayHref={dayHref}
        />
      )}
      {mode === "jour" && (
        <TimeGrid
          days={[date]}
          today={today}
          now={now}
          occurrences={visible}
          onOpen={setOpen}
          onCreate={create}
          dayHref={dayHref}
        />
      )}
      {mode === "semaine" && (
        <>
          <div className="hidden md:block">
            <TimeGrid
              days={week}
              today={today}
              now={now}
              occurrences={visible}
              onOpen={setOpen}
              onCreate={create}
              dayHref={dayHref}
            />
          </div>
          {/* Sept colonnes ne tiennent pas sur un téléphone : une liste par jour. */}
          <ol className="space-y-5 md:hidden">
            {week.map((d) => {
              const list = onDay(visible, d);
              return (
                <li key={d}>
                  <h2 className="mb-2 font-sans text-sm">
                    <Link
                      href={dayHref(d)}
                      className={cx(
                        "block font-semibold first-letter:uppercase",
                        d === today && "text-accent",
                      )}
                    >
                      {formatDay(d)}
                    </Link>
                  </h2>
                  {list.length ? (
                    <EventList day={d} occurrences={list} onOpen={setOpen} />
                  ) : (
                    <p className="text-ink-muted text-sm">Rien de prévu</p>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}

      {(draft || (open?.series && canEdit)) && (
        <EventDialog
          slug={slug}
          isOwner={isOwner}
          calendars={calendars}
          occurrence={open ?? undefined}
          draft={draft ?? undefined}
          onClose={() => {
            setOpen(null);
            setDraft(null);
          }}
        />
      )}
      {open && !(open.series && canEdit) && (
        <EventDetails
          occurrence={open}
          calendarName={calendars.find((c) => c.id === open.calendarId)?.name ?? "Agenda principal"}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
