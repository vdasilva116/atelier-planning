"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { id } from "@/lib/validation";
import { editPlanner, visibleTo } from "@/features/planner/access";
import { sportGoal, workout } from "./schema";
import { goalInput, workoutInput } from "./validation";

export async function saveWorkout(slug: string, workoutId: string | null, input: unknown) {
  const schema = z.object({ workoutId: id.nullable(), data: workoutInput });
  return editPlanner(slug, schema, { workoutId, data: input }, async (planner, parsed) => {
    const data = { ...parsed.data, isPrivate: planner.isOwner && parsed.data.isPrivate };
    if (!parsed.workoutId) {
      await db.insert(workout).values({ ownerId: planner.ownerId, ...data });
      return;
    }
    await db
      .update(workout)
      .set(data)
      .where(
        and(
          eq(workout.id, parsed.workoutId),
          eq(workout.ownerId, planner.ownerId),
          visibleTo(planner, workout.isPrivate),
        ),
      );
  });
}

export async function deleteWorkout(slug: string, workoutId: string) {
  return editPlanner(slug, id, workoutId, async (planner, valid) => {
    await db
      .delete(workout)
      .where(
        and(
          eq(workout.id, valid),
          eq(workout.ownerId, planner.ownerId),
          visibleTo(planner, workout.isPrivate),
        ),
      );
  });
}

export async function saveGoal(slug: string, perWeek: number) {
  return editPlanner(slug, goalInput, perWeek, async ({ ownerId }, valid) => {
    await db
      .insert(sportGoal)
      .values({ ownerId, perWeek: valid })
      .onConflictDoUpdate({ target: sportGoal.ownerId, set: { perWeek: valid } });
  });
}
