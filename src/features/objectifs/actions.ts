"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { id } from "@/lib/validation";
import { editPlanner, type Planner, visibleTo } from "@/features/planner/access";
import { yearGoal } from "./schema";
import { goalInput } from "./validation";

const editable = (planner: Planner, goalId: string) =>
  and(
    eq(yearGoal.id, goalId),
    eq(yearGoal.ownerId, planner.ownerId),
    visibleTo(planner, yearGoal.isPrivate),
  );

export async function saveYearGoal(slug: string, goalId: string | null, input: unknown) {
  const schema = z.object({ goalId: id.nullable(), data: goalInput });
  return editPlanner(slug, schema, { goalId, data: input }, async (planner, parsed) => {
    const data = { ...parsed.data, isPrivate: planner.isOwner && parsed.data.isPrivate };
    if (parsed.goalId) {
      await db.update(yearGoal).set(data).where(editable(planner, parsed.goalId));
    } else {
      await db.insert(yearGoal).values({ ownerId: planner.ownerId, ...data });
    }
  });
}

export async function moveYearGoal(slug: string, goalId: string, step: number) {
  const schema = z.object({ goalId: id, step: z.number().int().min(-1_000_000).max(1_000_000) });
  return editPlanner(slug, schema, { goalId, step }, async (planner, data) => {
    await db
      .update(yearGoal)
      .set({
        current: sql`greatest(0, least(10000000, ${yearGoal.current} + ${data.step}::int))`,
      })
      .where(editable(planner, data.goalId));
  });
}

export async function checkYearGoal(slug: string, goalId: string, done: boolean) {
  const schema = z.object({ goalId: id, done: z.boolean() });
  return editPlanner(slug, schema, { goalId, done }, async (planner, data) => {
    await db.update(yearGoal).set({ done: data.done }).where(editable(planner, data.goalId));
  });
}

export async function deleteYearGoal(slug: string, goalId: string) {
  return editPlanner(slug, id, goalId, async (planner, valid) => {
    await db.delete(yearGoal).where(editable(planner, valid));
  });
}
