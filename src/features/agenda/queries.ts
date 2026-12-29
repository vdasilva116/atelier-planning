import "server-only";
import { and, asc, eq, gte, isNull, lte, ne, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { addDays, diffDays } from "@/lib/dates";
import type { Planner } from "@/features/planner/access";
import { expandDates, type Occurrence, sortOccurrences } from "./occurrences";
import { calendar, event, importedEvent } from "./schema";

/** Agendas visibles. Le lien iCal ne sort jamais du serveur. */
export async function getCalendars(planner: Planner) {
  const rows = await db
    .select({
      id: calendar.id,
      name: calendar.name,
      color: calendar.color,
      kind: calendar.kind,
      isPrivate: calendar.isPrivate,
      lastSyncedAt: calendar.lastSyncedAt,
      lastError: calendar.lastError,
    })
    .from(calendar)
    .where(eq(calendar.ownerId, planner.ownerId))
    .orderBy(asc(calendar.createdAt));
  return planner.isOwner
    ? rows
    : rows.filter((c) => !c.isPrivate).map((c) => ({ ...c, lastError: null }));
}
export type CalendarInfo = Awaited<ReturnType<typeof getCalendars>>[number];

/** Pour un invité, un événement privé devient un simple créneau « Occupé ». */
function mask(o: Occurrence, index: number): Occurrence {
  return {
    ...o,
    key: `occupe-${index}-${o.startDate}`,
    title: "Occupé",
    location: null,
    notes: null,
    color: "ardoise",
    calendarId: null,
    busy: true,
    series: null,
  };
}

/** Tous les événements entre deux jours inclus, répétitions dépliées. */
export async function getOccurrences(planner: Planner, from: string, to: string) {
  const [own, imported] = await Promise.all([
    db
      .select({ e: event, color: calendar.color, calendarPrivate: calendar.isPrivate })
      .from(event)
      .leftJoin(calendar, eq(calendar.id, event.calendarId))
      .where(
        and(
          eq(event.ownerId, planner.ownerId),
          lte(event.startDate, to),
          or(ne(event.recurrence, "none"), gte(event.endDate, from)),
          or(isNull(event.until), gte(event.until, addDays(from, -366))),
        ),
      ),
    db
      .select({ e: importedEvent, color: calendar.color, calendarPrivate: calendar.isPrivate })
      .from(importedEvent)
      .innerJoin(calendar, eq(calendar.id, importedEvent.calendarId))
      .where(
        and(
          eq(calendar.ownerId, planner.ownerId),
          lte(importedEvent.startDate, to),
          gte(importedEvent.endDate, from),
        ),
      ),
  ]);

  const list: Occurrence[] = [];
  for (const { e, color, calendarPrivate } of own) {
    const { id, startDate, startTime, endDate, endTime, recurrence, until } = e;
    const length = diffDays(startDate, endDate);
    for (const date of expandDates(e, from, to)) {
      list.push({
        key: `${id}-${date}`,
        title: e.title,
        location: e.location,
        notes: e.notes,
        color: color ?? "canard",
        calendarId: e.calendarId,
        busy: false,
        isPrivate: e.isPrivate || Boolean(calendarPrivate),
        startDate: date,
        startTime,
        endDate: addDays(date, length),
        endTime,
        series: { id, startDate, startTime, endDate, endTime, recurrence, until },
      });
    }
  }
  for (const { e, color, calendarPrivate } of imported) {
    list.push({
      key: e.id,
      title: e.title,
      location: e.location,
      notes: e.notes,
      color,
      calendarId: e.calendarId,
      busy: false,
      isPrivate: calendarPrivate,
      startDate: e.startDate,
      startTime: e.startTime,
      endDate: e.endDate,
      endTime: e.endTime,
      series: null,
    });
  }
  return sortOccurrences(
    planner.isOwner ? list : list.map((o, i) => (o.isPrivate ? mask(o, i) : o)),
  );
}
