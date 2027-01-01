"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { todayKey } from "@/lib/dates";
import { id } from "@/lib/validation";
import { profile } from "@/features/profil/schema";
import { editCycle } from "./access";
import { periodConflict } from "./rules";
import { cycleDay, period } from "./schema";
import { dayInput, periodInput } from "./validation";

const FUTURE = { error: "Choisis une date passée ou aujourd’hui." };

export async function savePeriod(periodId: string | null, input: unknown) {
  const schema = z.object({ periodId: id.nullable(), data: periodInput });
  return editCycle(schema, { periodId, data: input }, async (ownerId, parsed) => {
    const { data } = parsed;
    const today = todayKey();
    if (data.startDate > today || (data.endDate && data.endDate > today)) return FUTURE;
    const all = await db.select().from(period).where(eq(period.ownerId, ownerId));
    const conflict = periodConflict(
      data,
      all.filter((p) => p.id !== parsed.periodId),
    );
    if (conflict) return { error: conflict };
    if (parsed.periodId) {
      await db
        .update(period)
        .set(data)
        .where(and(eq(period.id, parsed.periodId), eq(period.ownerId, ownerId)));
    } else {
      await db
        .insert(period)
        .values({ ownerId, ...data })
        .onConflictDoNothing();
    }
  });
}

export async function deletePeriod(periodId: string) {
  return editCycle(id, periodId, async (ownerId, valid) => {
    await db.delete(period).where(and(eq(period.id, valid), eq(period.ownerId, ownerId)));
  });
}

/** Note un jour. Tout vide = on efface ce jour. */
export async function saveCycleDay(input: unknown) {
  return editCycle(dayInput, input, async (ownerId, { date, ...data }) => {
    if (date > todayKey()) return FUTURE;
    if (!data.flow && !data.note && data.symptoms.length === 0) {
      await db.delete(cycleDay).where(and(eq(cycleDay.ownerId, ownerId), eq(cycleDay.date, date)));
      return;
    }
    await db
      .insert(cycleDay)
      .values({ ownerId, date, ...data })
      .onConflictDoUpdate({ target: [cycleDay.ownerId, cycleDay.date], set: data });
  });
}

export async function shareCycle(shared: boolean) {
  return editCycle(z.boolean(), shared, async (ownerId, valid) => {
    await db.update(profile).set({ cycleShared: valid }).where(eq(profile.userId, ownerId));
  });
}
