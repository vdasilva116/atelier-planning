import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import type { Planner } from "@/features/planner/access";
import { waterDay, waterGoal } from "./schema";
import { DEFAULT_WATER_GOAL } from "./validation";

export async function getWater(planner: Planner, day: string) {
  const [[drunk], [goal]] = await Promise.all([
    db
      .select({ ml: waterDay.ml })
      .from(waterDay)
      .where(and(eq(waterDay.ownerId, planner.ownerId), eq(waterDay.date, day))),
    db.select().from(waterGoal).where(eq(waterGoal.ownerId, planner.ownerId)),
  ]);
  return { ml: drunk?.ml ?? 0, goal: goal?.ml ?? DEFAULT_WATER_GOAL };
}
