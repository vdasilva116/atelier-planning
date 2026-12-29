import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { type Planner, visibleTo } from "@/features/planner/access";
import { yearGoal } from "./schema";

export function getGoals(planner: Planner, year: number) {
  return db
    .select({
      id: yearGoal.id,
      title: yearGoal.title,
      target: yearGoal.target,
      unit: yearGoal.unit,
      current: yearGoal.current,
      done: yearGoal.done,
      isPrivate: yearGoal.isPrivate,
    })
    .from(yearGoal)
    .where(
      and(
        eq(yearGoal.ownerId, planner.ownerId),
        eq(yearGoal.year, year),
        visibleTo(planner, yearGoal.isPrivate),
      ),
    )
    .orderBy(asc(yearGoal.createdAt));
}
export type Goal = Awaited<ReturnType<typeof getGoals>>[number];
