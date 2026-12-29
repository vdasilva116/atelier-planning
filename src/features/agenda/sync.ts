import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { addDays, todayKey } from "@/lib/dates";
import { fetchIcs } from "./fetch-ics";
import { parseIcs } from "./ics";
import { calendar, importedEvent, type ImportedEventInput } from "./schema";

/** On garde un an d'historique et un an et demi d'avance. */
export function readIcs(source: string) {
  const today = todayKey();
  return parseIcs(source, addDays(today, -365), addDays(today, 550));
}

export async function replaceImported(calendarId: string, events: ImportedEventInput[]) {
  await db.transaction(async (tx) => {
    await tx.delete(importedEvent).where(eq(importedEvent.calendarId, calendarId));
    for (let i = 0; i < events.length; i += 500) {
      await tx
        .insert(importedEvent)
        .values(events.slice(i, i + 500).map((e) => ({ ...e, calendarId })));
    }
    await tx
      .update(calendar)
      .set({ lastSyncedAt: new Date(), lastAttemptAt: new Date(), lastError: null })
      .where(eq(calendar.id, calendarId));
  });
}

/** Télécharge un lien iCal. En cas d'échec, les anciens événements restent affichés. */
export async function syncCalendar(row: { id: string; url: string | null }) {
  if (!row.url) return { error: "Cet agenda n’a pas de lien." };
  let source: string;
  try {
    source = await fetchIcs(row.url);
  } catch {
    return fail(row.id, "Lien injoignable. Vérifie qu’il est toujours valable.");
  }
  let events: ImportedEventInput[];
  try {
    events = readIcs(source);
  } catch {
    return fail(row.id, "Ce lien ne renvoie pas un agenda iCal.");
  }
  await replaceImported(row.id, events);
  return {};
}

async function fail(id: string, message: string) {
  await db
    .update(calendar)
    .set({ lastError: message, lastAttemptAt: new Date() })
    .where(eq(calendar.id, id));
  return { error: message };
}
