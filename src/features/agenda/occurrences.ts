import { addDays, addMonths, dayInMonth, diffDays, monthOf, toMinutes } from "@/lib/dates";
import type { CalendarColor } from "./colors";
import type { Recurrence } from "./schema";

type When = {
  startDate: string;
  startTime: string | null;
  endDate: string;
  endTime: string | null;
};

/** Un événement tel qu'il s'affiche, à une date précise. */
export type Occurrence = When & {
  key: string;
  title: string;
  location: string | null;
  notes: string | null;
  color: CalendarColor;
  calendarId: string | null;
  /** Vrai si l'invité ne doit voir que « Occupé ». */
  busy: boolean;
  isPrivate: boolean;
  /** Prénom, quand l'événement vient de l'agenda d'un proche. */
  person?: string;
  /** Présent seulement si l'événement est modifiable dans l'app. */
  series: (When & { id: string; recurrence: Recurrence; until: string | null }) | null;
};

/** « Léa : Dentiste » pour un proche, « Dentiste » pour moi. */
export const fullTitle = (o: Pick<Occurrence, "title" | "person">) =>
  o.person ? `${o.person} : ${o.title}` : o.title;

const step: Record<Exclude<Recurrence, "none" | "monthly" | "yearly">, number> = {
  daily: 1,
  weekly: 7,
  biweekly: 14,
};

/** Dates de début d'une série qui touchent l'intervalle [from, to]. */
export function expandDates(
  e: Pick<When, "startDate" | "endDate"> & {
    recurrence: Recurrence;
    until: string | null;
    skipped: string[];
  },
  from: string,
  to: string,
): string[] {
  const length = diffDays(e.startDate, e.endDate);
  const earliest = addDays(from, -length);
  const last = e.until && e.until < to ? e.until : to;
  const dates: string[] = [];
  const add = (d: string) => {
    if (d >= earliest && d <= last && !e.skipped.includes(d)) dates.push(d);
  };

  if (e.recurrence === "none") {
    if (e.startDate >= earliest && e.startDate <= to) dates.push(e.startDate);
  } else if (e.recurrence === "monthly" || e.recurrence === "yearly") {
    const months = e.recurrence === "monthly" ? 1 : 12;
    const day = Number(e.startDate.slice(8));
    for (let m = monthOf(e.startDate); m <= monthOf(last); m = addMonths(m, months)) {
      add(dayInMonth(m, day));
    }
  } else {
    const n = step[e.recurrence];
    const skip = Math.max(0, Math.floor(diffDays(e.startDate, earliest) / n));
    for (let d = addDays(e.startDate, skip * n); d <= last; d = addDays(d, n)) add(d);
  }
  return dates;
}

/** Toute la journée d'abord, puis par heure de début. */
export function sortOccurrences<T extends When & { title: string }>(list: T[]): T[] {
  const rank = (o: T) => `${o.startDate} ${o.startTime ?? ""}`;
  return [...list].sort(
    (a, b) => rank(a).localeCompare(rank(b)) || a.title.localeCompare(b.title, "fr"),
  );
}

export function onDay<T extends When>(list: T[], day: string): T[] {
  return list.filter(
    (o) =>
      o.startDate <= day &&
      o.endDate >= day &&
      // Finir à minuit pile ne compte pas comme un jour de plus.
      !(o.endDate === day && o.endTime === "00:00" && o.startDate < day),
  );
}

/** Heures à afficher pour un jour donné. */
export function timeLabel(o: When, day: string): string {
  if (!o.startTime || !o.endTime) return "Toute la journée";
  const starts = o.startDate === day;
  const ends = o.endDate === day || (o.endTime === "00:00" && o.endDate === addDays(day, 1));
  if (starts && ends) return `${o.startTime} – ${o.endTime}`;
  if (starts) return `Dès ${o.startTime}`;
  if (ends) return `Jusqu’à ${o.endTime}`;
  return "Toute la journée";
}

export type Block<T> = { item: T; top: number; end: number; column: number; columns: number };

/** Place les événements d'un jour côte à côte quand ils se chevauchent (minutes 0 → 1440). */
export function layoutDay<T extends When>(list: T[], day: string): Block<T>[] {
  const blocks = onDay(list, day)
    .filter((o) => o.startTime && o.endTime)
    .map((item) => {
      const top = item.startDate < day ? 0 : toMinutes(item.startTime!);
      const end = item.endDate > day ? 1440 : toMinutes(item.endTime!);
      // Un événement très court reste lisible et cliquable.
      return { item, top: Math.min(top, 1410), end: Math.max(end, Math.min(top, 1410) + 30) };
    })
    .sort((a, b) => a.top - b.top || b.end - a.end);

  const result: Block<T>[] = [];
  let group: Block<T>[] = [];
  let columnEnds: number[] = [];
  let groupEnd = -1;
  const close = () => {
    for (const b of group) b.columns = columnEnds.length;
    result.push(...group);
    group = [];
    columnEnds = [];
  };
  for (const b of blocks) {
    if (b.top >= groupEnd) close();
    let column = columnEnds.findIndex((end) => end <= b.top);
    if (column === -1) column = columnEnds.length;
    columnEnds[column] = b.end;
    groupEnd = group.length ? Math.max(groupEnd, b.end) : b.end;
    group.push({ ...b, column, columns: 1 });
  }
  close();
  return result;
}

export type Status = { state: "busy" | "free"; text: string };

/** « Cours jusqu'à 17:00 », « Libre jusqu'à 14:00 »… d'après l'agenda du jour. */
export function statusAt(list: (When & { title: string })[], day: string, time: string): Status {
  const now = toMinutes(time);
  const timed = onDay(list, day)
    .filter((o) => o.startTime && o.endTime)
    .map((o) => ({
      title: o.title,
      start: o.startDate < day ? 0 : toMinutes(o.startTime!),
      end: o.endDate > day ? 1440 : toMinutes(o.endTime!),
      endTime: o.endTime!,
      endsToday: o.endDate === day,
      startTime: o.startTime!,
    }))
    .sort((a, b) => a.start - b.start);

  const current = timed.find((o) => o.start <= now && now < o.end);
  if (current) {
    return {
      state: "busy",
      text: current.endsToday ? `${current.title} jusqu’à ${current.endTime}` : current.title,
    };
  }
  const next = timed.find((o) => o.start > now);
  if (next) return { state: "free", text: `Libre jusqu’à ${next.startTime}` };
  return { state: "free", text: timed.length ? "Libre, journée terminée" : "Libre aujourd’hui" };
}
