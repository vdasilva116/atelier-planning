import "server-only";
import { and, asc, between, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import type { Planner } from "@/features/planner/access";
import { cycleDay, period } from "./schema";

export function getPeriods({ ownerId }: Planner) {
  return db
    .select({ id: period.id, startDate: period.startDate, endDate: period.endDate })
    .from(period)
    .where(eq(period.ownerId, ownerId))
    .orderBy(asc(period.startDate));
}
export type Period = Awaited<ReturnType<typeof getPeriods>>[number];

/** Flux, symptômes et notes : jamais envoyés à un proche, même si le cycle est visible. */
export async function getCycleDays({ ownerId, isOwner }: Planner, from: string, to: string) {
  if (!isOwner) return [];
  return db
    .select({
      date: cycleDay.date,
      flow: cycleDay.flow,
      symptoms: cycleDay.symptoms,
      note: cycleDay.note,
    })
    .from(cycleDay)
    .where(and(eq(cycleDay.ownerId, ownerId), between(cycleDay.date, from, to)));
}
export type CycleDay = Awaited<ReturnType<typeof getCycleDays>>[number];
