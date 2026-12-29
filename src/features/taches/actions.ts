"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { id } from "@/lib/validation";
import { editPlanner, type Planner, visibleTo } from "@/features/planner/access";
import { task } from "./schema";
import { taskInput } from "./validation";

const editable = (planner: Planner, taskId: string) =>
  and(eq(task.id, taskId), eq(task.ownerId, planner.ownerId), visibleTo(planner, task.isPrivate));

export async function saveTask(slug: string, taskId: string | null, input: unknown) {
  const schema = z.object({ taskId: id.nullable(), data: taskInput });
  return editPlanner(slug, schema, { taskId, data: input }, async (planner, parsed) => {
    const data = { ...parsed.data, isPrivate: planner.isOwner && parsed.data.isPrivate };
    if (parsed.taskId) {
      await db.update(task).set(data).where(editable(planner, parsed.taskId));
    } else {
      await db
        .insert(task)
        .values({ ...data, ownerId: planner.ownerId, createdBy: planner.viewerId });
    }
  });
}

export async function toggleTask(slug: string, taskId: string, done: boolean) {
  const schema = z.object({ taskId: id, done: z.boolean() });
  return editPlanner(slug, schema, { taskId, done }, async (planner, data) => {
    await db
      .update(task)
      .set({ doneAt: data.done ? new Date() : null })
      .where(editable(planner, data.taskId));
  });
}

export async function deleteTask(slug: string, taskId: string) {
  return editPlanner(slug, id, taskId, async (planner, valid) => {
    await db.delete(task).where(editable(planner, valid));
  });
}

export async function clearDoneTasks(slug: string) {
  return editPlanner(slug, z.null(), null, async (planner) => {
    // On les garde en base : le récap du mois compte les tâches terminées.
    await db
      .update(task)
      .set({ archived: true })
      .where(
        and(
          eq(task.ownerId, planner.ownerId),
          isNotNull(task.doneAt),
          visibleTo(planner, task.isPrivate),
        ),
      );
  });
}
