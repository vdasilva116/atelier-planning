import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/lib/db";
import type { ActionResult } from "@/lib/use-action";
import { editPlanner, type Planner } from "@/features/planner/access";
import { profile } from "@/features/profil/schema";

const getSettings = cache(async (ownerId: string) => {
  const [row] = await db
    .select({ sex: profile.sex, shared: profile.cycleShared })
    .from(profile)
    .where(eq(profile.userId, ownerId));
  return { enabled: row?.sex === "femme", shared: row?.shared ?? false };
});

/**
 * Le suivi du cycle est réservé à la personne concernée. Ses proches n'en savent rien,
 * même son existence, tant qu'elle ne l'a pas rendu visible. null = pas d'accès.
 */
export async function findCycle({ ownerId, isOwner }: Planner) {
  const { enabled, shared } = await getSettings(ownerId);
  return enabled && (isOwner || shared) ? { shared } : null;
}

/** Écritures : toujours chez soi, même si un proche a le droit de modifier le planner. */
export function editCycle<S extends z.ZodType>(
  schema: S,
  input: unknown,
  run: (ownerId: string, data: z.infer<S>) => Promise<ActionResult | void>,
) {
  return editPlanner("moi", schema, input, async (planner, data) => {
    if (!(await findCycle(planner))) return { error: "Le suivi du cycle n’est pas activé." };
    return run(planner.ownerId, data);
  });
}
