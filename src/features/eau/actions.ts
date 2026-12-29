"use server";

import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { todayKey } from "@/lib/dates";
import { editPlanner } from "@/features/planner/access";
import { waterDay, waterGoal } from "./schema";
import { MAX_DAY_ML, waterGoalInput, waterStep } from "./validation";

/** Ajoute (ou retire) de l'eau aujourd'hui. Le calcul se fait en base : deux clics rapides comptent. */
export async function drink(slug: string, ml: number) {
  return editPlanner(slug, waterStep, ml, async ({ ownerId }, step) => {
    await db
      .insert(waterDay)
      .values({ ownerId, date: todayKey(), ml: Math.max(0, step) })
      .onConflictDoUpdate({
        target: [waterDay.ownerId, waterDay.date],
        set: { ml: sql`greatest(0, least(${MAX_DAY_ML}::int, ${waterDay.ml} + ${step}::int))` },
      });
  });
}

export async function saveWaterGoal(slug: string, ml: number) {
  return editPlanner(slug, waterGoalInput, ml, async ({ ownerId }, valid) => {
    await db
      .insert(waterGoal)
      .values({ ownerId, ml: valid })
      .onConflictDoUpdate({ target: waterGoal.ownerId, set: { ml: valid } });
  });
}
