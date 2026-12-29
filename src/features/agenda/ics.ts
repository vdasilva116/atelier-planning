import ICAL from "ical.js";
import { addDays, fromLocal, toKey, toTime } from "@/lib/dates";
import type { ImportedEventInput } from "./schema";

const MAX_EVENTS = 5000;
const MAX_STEPS = 20_000;

const pad = (n: number) => String(n).padStart(2, "0");

function isIanaZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Convertit une heure iCal, quel que soit son fuseau, en jour + heure de Paris. */
function toParis(t: ICAL.Time, tzid: string | null): { date: string; time: string | null } {
  const date = `${String(t.year).padStart(4, "0")}-${pad(t.month)}-${pad(t.day)}`;
  if (t.isDate) return { date, time: null };
  const time = `${pad(t.hour)}:${pad(t.minute)}`;
  let instant: Date | null = null;
  if (t.zone === ICAL.Timezone.utcTimezone) instant = t.toJSDate();
  else if (tzid && isIanaZone(tzid)) instant = fromLocal(date, time, tzid);
  // Fuseau maison décrit dans le fichier (Outlook : « Romance Standard Time »).
  else if (t.zone && t.zone !== ICAL.Timezone.localTimezone) instant = t.toJSDate();
  // Heure « flottante » : on la prend telle quelle.
  return instant ? { date: toKey(instant), time: toTime(instant) } : { date, time };
}

const text = (v: unknown, max: number) => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  return s || null;
};

function tzidOf(item: ICAL.Event, name: "dtstart" | "dtend") {
  const property =
    item.component.getFirstProperty(name) ?? item.component.getFirstProperty("dtstart");
  const tzid = property?.getParameter("tzid");
  return typeof tzid === "string" ? tzid : null;
}

/**
 * Lit un fichier iCal et déplie les répétitions entre deux dates.
 * Lève une erreur si le contenu n'est pas un agenda.
 */
export function parseIcs(source: string, from: string, to: string): ImportedEventInput[] {
  const root = new ICAL.Component(ICAL.parse(source.trim()));
  if (root.name !== "vcalendar") throw new Error("Pas un agenda iCal");

  const masters: ICAL.Event[] = [];
  const exceptions: ICAL.Event[] = [];
  for (const component of root.getAllSubcomponents("vevent")) {
    if (!component.getFirstPropertyValue("dtstart")) continue;
    const e = new ICAL.Event(component, { exceptions: [] });
    (e.isRecurrenceException() ? exceptions : masters).push(e);
  }
  const byUid = new Map(masters.map((e) => [e.uid, e]));
  for (const e of exceptions) {
    const master = byUid.get(e.uid);
    if (master) master.relateException(e);
    else masters.push(e);
  }

  const result: ImportedEventInput[] = [];
  const add = (item: ICAL.Event, start: ICAL.Time, end: ICAL.Time) => {
    if (item.component.getFirstPropertyValue("status") === "CANCELLED") return;
    const s = toParis(start, tzidOf(item, "dtstart"));
    const f = toParis(end, tzidOf(item, "dtend"));
    // En iCal, la fin d'un événement « journée » est le lendemain.
    if (!s.time) f.date = f.date > s.date ? addDays(f.date, -1) : s.date;
    if (f.date < s.date || (f.date === s.date && s.time && f.time && f.time < s.time)) {
      Object.assign(f, s);
    }
    if (f.date < from || s.date > to) return;
    result.push({
      title: text(item.summary, 200) ?? "Sans titre",
      location: text(item.location, 200),
      notes: text(item.description, 2000),
      startDate: s.date,
      startTime: s.time,
      endDate: f.date,
      endTime: s.time ? (f.time ?? s.time) : null,
    });
  };

  // Marge d'un jour : les fuseaux peuvent décaler la date.
  const stop = addDays(to, 1);
  for (const e of masters) {
    if (result.length >= MAX_EVENTS) break;
    if (!e.isRecurring()) {
      add(e, e.startDate, e.endDate);
      continue;
    }
    const iterator = e.iterator();
    for (let i = 0; i < MAX_STEPS && result.length < MAX_EVENTS; i++) {
      const next = iterator.next();
      if (!next || next.toString().slice(0, 10) > stop) break;
      const { item, startDate, endDate } = e.getOccurrenceDetails(next);
      add(item, startDate, endDate);
    }
  }
  return result;
}
