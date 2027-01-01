"use server";

import { and, eq, isNull, lt, or } from "drizzle-orm";
import { z } from "zod";
import { matches } from "@/lib/search";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { addDays, todayKey } from "@/lib/dates";
import { dateKey, id, requiredText } from "@/lib/validation";
import {
  editPlanner,
  findPlanner,
  type Planner,
  refreshPlanner,
  visibleTo,
} from "@/features/planner/access";
import { normalizeCalendarUrl } from "./net-guard";
import { type Occurrence, sortOccurrences } from "./occurrences";
import { getOccurrences, getPeopleOccurrences } from "./queries";
import { calendar, event } from "./schema";
import { readIcs, replaceImported, syncCalendar } from "./sync";
import { calendarInput, eventInput } from "./validation";

const MAX_CALENDARS = 20;
const MAX_FILE_BYTES = 3 * 1024 * 1024;
const SYNC_EVERY_MS = 60 * 60 * 1000;

/** On ne range un événement que dans un agenda local, visible, de ce planner. */
async function canUseCalendar(planner: Planner, calendarId: string | null) {
  if (!calendarId) return true;
  const [row] = await db
    .select({ id: calendar.id })
    .from(calendar)
    .where(
      and(
        eq(calendar.id, calendarId),
        eq(calendar.ownerId, planner.ownerId),
        eq(calendar.kind, "local"),
        visibleTo(planner, calendar.isPrivate),
      ),
    );
  return Boolean(row);
}

/** Événement modifiable par la personne connectée (les privés restent au propriétaire). */
async function findEvent(planner: Planner, eventId: string) {
  const [row] = await db
    .select()
    .from(event)
    .where(
      and(
        eq(event.id, eventId),
        eq(event.ownerId, planner.ownerId),
        visibleTo(planner, event.isPrivate),
      ),
    );
  return row && (await canUseCalendar(planner, row.calendarId)) ? row : null;
}

export async function saveEvent(slug: string, eventId: string | null, input: unknown) {
  const schema = z.object({ eventId: id.nullable(), data: eventInput });
  return editPlanner(slug, schema, { eventId, data: input }, async (planner, parsed) => {
    const data = { ...parsed.data, isPrivate: planner.isOwner && parsed.data.isPrivate };
    if (!(await canUseCalendar(planner, data.calendarId))) return { error: "Agenda introuvable" };
    if (!parsed.eventId) {
      await db.insert(event).values({ ownerId: planner.ownerId, ...data });
      return;
    }
    const current = await findEvent(planner, parsed.eventId);
    if (!current) return { error: "Événement introuvable" };
    await db.update(event).set(data).where(eq(event.id, current.id));
  });
}

/** Supprime toute la série, ou seulement la date donnée. */
export async function deleteEvent(slug: string, eventId: string, onlyDate: string | null) {
  const schema = z.object({ eventId: id, onlyDate: dateKey.nullable() });
  return editPlanner(slug, schema, { eventId, onlyDate }, async (planner, data) => {
    const current = await findEvent(planner, data.eventId);
    if (!current) return { error: "Événement introuvable" };
    if (data.onlyDate && current.recurrence !== "none") {
      await db
        .update(event)
        .set({ skipped: [...new Set([...current.skipped, data.onlyDate])] })
        .where(eq(event.id, current.id));
    } else {
      await db.delete(event).where(eq(event.id, current.id));
    }
  });
}

/** Les agendas se gèrent uniquement chez soi : leur lien est un secret. */
export async function addCalendar(form: FormData): Promise<ActionResult> {
  const input = {
    name: form.get("name"),
    color: form.get("color"),
    isPrivate: form.get("isPrivate") === "on",
  };
  return editPlanner("moi", calendarInput, input, async (planner, data) => {
    const existing = await db.$count(calendar, eq(calendar.ownerId, planner.ownerId));
    if (existing >= MAX_CALENDARS) return { error: `${MAX_CALENDARS} agendas maximum` };

    const kind = form.get("kind");
    const values = { ownerId: planner.ownerId, ...data };
    if (kind === "link") {
      const url = normalizeCalendarUrl(String(form.get("url") ?? "").slice(0, 2000));
      if (!url) return { error: "Lien invalide. Il commence par https:// ou webcal://" };
      const [row] = await db
        .insert(calendar)
        .values({ ...values, kind, url })
        .returning();
      const result = await syncCalendar(row);
      // Un lien qui ne marche pas dès l'ajout est sûrement une erreur de copie.
      if (result.error) await db.delete(calendar).where(eq(calendar.id, row.id));
      return result;
    }
    if (kind === "file") {
      const events = await readFile(form.get("file"));
      if ("error" in events) return events;
      const [row] = await db
        .insert(calendar)
        .values({ ...values, kind })
        .returning();
      await replaceImported(row.id, events.list);
      return;
    }
    await db.insert(calendar).values({ ...values, kind: "local" });
  });
}

async function readFile(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return { error: "Choisis un fichier .ics" };
  if (file.size > MAX_FILE_BYTES) return { error: "Fichier trop volumineux (3 Mo maximum)" };
  try {
    return { list: readIcs(await file.text()) };
  } catch {
    return { error: "Ce fichier n’est pas un agenda .ics valide." };
  }
}

const mine = (planner: Planner, calendarId: string) =>
  and(eq(calendar.id, calendarId), eq(calendar.ownerId, planner.ownerId));

/** Modifie un agenda ; pour un import par fichier, remplace son contenu si un fichier est joint. */
export async function updateCalendar(calendarId: string, form: FormData): Promise<ActionResult> {
  const schema = z.object({ calendarId: id, data: calendarInput });
  const data = {
    name: form.get("name"),
    color: form.get("color"),
    isPrivate: form.get("isPrivate") === "on",
  };
  return editPlanner("moi", schema, { calendarId, data }, async (planner, parsed) => {
    const [row] = await db
      .update(calendar)
      .set(parsed.data)
      .where(mine(planner, parsed.calendarId))
      .returning();
    if (!row) return { error: "Agenda introuvable" };
    const file = form.get("file");
    if (row.kind === "file" && file instanceof File && file.size > 0) {
      const events = await readFile(file);
      if ("error" in events) return events;
      await replaceImported(row.id, events.list);
    }
  });
}

export async function deleteCalendar(calendarId: string) {
  return editPlanner("moi", id, calendarId, async (planner, valid) => {
    await db.delete(calendar).where(mine(planner, valid));
  });
}

export async function syncNow(calendarId: string) {
  return editPlanner("moi", id, calendarId, async (planner, valid) => {
    const [row] = await db.select().from(calendar).where(mine(planner, valid));
    return row ? syncCalendar(row) : { error: "Agenda introuvable" };
  });
}

/**
 * Met à jour les liens iCal de plus d'une heure. Appelé à l'ouverture du planner,
 * y compris par un invité en lecture : ça ne modifie que la copie locale.
 */
export async function syncStale(slug: string): Promise<void> {
  const planner = await findPlanner(String(slug));
  if (!planner) return;
  // Réserver l'agenda en une requête évite deux téléchargements en même temps.
  const rows = await db
    .update(calendar)
    .set({ lastAttemptAt: new Date() })
    .where(
      and(
        eq(calendar.ownerId, planner.ownerId),
        eq(calendar.kind, "link"),
        or(
          isNull(calendar.lastAttemptAt),
          lt(calendar.lastAttemptAt, new Date(Date.now() - SYNC_EVERY_MS)),
        ),
      ),
    )
    .returning();
  if (rows.length === 0) return;
  await Promise.all(rows.map(syncCalendar));
  refreshPlanner();
}

export type FoundEvent = {
  key: string;
  date: string;
  time: string | null;
  title: string;
  person?: string;
  location: string | null;
};
const MAX_FOUND = 30;

/** Cherche par titre ou lieu, de six mois en arrière à un an en avant. */
export async function searchEvents(
  slug: string,
  query: string,
): Promise<ActionResult & { found?: { coming: FoundEvent[]; past: FoundEvent[] } }> {
  const planner = await findPlanner(String(slug));
  if (!planner) return { error: "Planner introuvable" };
  const parsed = requiredText(100, "Écris ce que tu cherches").safeParse(query);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const today = todayKey();
  const from = addDays(today, -180);
  const to = addDays(today, 365);
  const [own, theirs] = await Promise.all([
    getOccurrences(planner, from, to),
    planner.isOwner ? getPeopleOccurrences(from, to) : [],
  ]);
  const list = sortOccurrences([...own, ...theirs]).filter(
    (o) => !o.busy && matches(parsed.data, o.title, o.location, o.person),
  );
  // Un événement répété n'apparaît qu'une fois : sa prochaine date, ou sa dernière.
  const seen = new Set<string>();
  const once = (o: Occurrence) => {
    const key = o.series && o.series.recurrence !== "none" ? o.series.id : o.key;
    return !seen.has(key) && Boolean(seen.add(key));
  };
  const pick = (o: Occurrence): FoundEvent => ({
    key: o.key,
    date: o.startDate,
    time: o.startTime,
    title: o.title,
    person: o.person,
    location: o.location,
  });
  const coming = list.filter((o) => o.endDate >= today && once(o));
  const past = list
    .filter((o) => o.endDate < today)
    .reverse()
    .filter(once);
  return {
    found: {
      coming: coming.slice(0, MAX_FOUND).map(pick),
      past: past.slice(0, MAX_FOUND).map(pick),
    },
  };
}
