import "server-only";
import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { addDays, startOfWeek, todayKey } from "@/lib/dates";
import { type Planner, visibleTo } from "@/features/planner/access";
import { sportGoal, workout } from "./schema";
import { DEFAULT_GOAL } from "./validation";

/** Séances des dernières semaines, de la plus récente à la plus ancienne, et l'objectif. */
export async function getSport(planner: Planner, weeks = 12) {
  const since = addDays(startOfWeek(todayKey()), -7 * (weeks - 1));
  const [workouts, [goal]] = await Promise.all([
    db
      .select({
        id: workout.id,
        activity: workout.activity,
        minutes: workout.minutes,
        date: workout.date,
        note: workout.note,
        isPrivate: workout.isPrivate,
      })
      .from(workout)
      .where(
        and(
          eq(workout.ownerId, planner.ownerId),
          gte(workout.date, since),
          visibleTo(planner, workout.isPrivate),
        ),
      )
      .orderBy(desc(workout.date), desc(workout.createdAt)),
    db.select().from(sportGoal).where(eq(sportGoal.ownerId, planner.ownerId)),
  ]);
  return { workouts, goal: goal?.perWeek ?? DEFAULT_GOAL };
}
export type Workout = Awaited<ReturnType<typeof getSport>>["workouts"][number];
