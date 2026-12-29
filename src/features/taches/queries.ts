import "server-only";
import { and, asc, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { type Planner, visibleTo } from "@/features/planner/access";
import { task } from "./schema";

const DONE_SHOWN = 20;

/** Tâches à faire (les plus urgentes d'abord), puis les dernières terminées. */
export async function getTasks(planner: Planner) {
  const select = () =>
    db
      .select({
        id: task.id,
        title: task.title,
        dueDate: task.dueDate,
        isPrivate: task.isPrivate,
        doneAt: task.doneAt,
        createdBy: task.createdBy,
        authorName: user.name,
      })
      .from(task)
      .leftJoin(user, eq(user.id, task.createdBy));
  const mine = and(eq(task.ownerId, planner.ownerId), visibleTo(planner, task.isPrivate));
  const [todo, done] = await Promise.all([
    select()
      .where(and(mine, isNull(task.doneAt)))
      .orderBy(sql`${task.dueDate} asc nulls last`, asc(task.createdAt)),
    select()
      .where(and(mine, isNotNull(task.doneAt), eq(task.archived, false)))
      .orderBy(desc(task.doneAt))
      .limit(DONE_SHOWN),
  ]);
  // Le nom de l'auteur n'est utile que si quelqu'un d'autre a laissé la tâche.
  return [...todo, ...done].map(({ createdBy, authorName, doneAt, ...t }) => ({
    ...t,
    done: doneAt !== null,
    from: createdBy !== planner.ownerId ? authorName : null,
  }));
}
export type TaskItem = Awaited<ReturnType<typeof getTasks>>[number];
