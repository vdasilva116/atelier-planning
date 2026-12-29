import "server-only";
import { cache } from "react";
import { and, eq, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { requireUser } from "@/lib/session";
import { plannerShare } from "./schema";

/**
 * ⭐ Le seul endroit qui décide qui voit et qui modifie quoi.
 * L'adresse contient soit « moi », soit l'id de la personne chez qui on est :
 * ce texte vient du navigateur, il est donc revérifié à chaque lecture et écriture.
 */
export type Planner = {
  slug: string;
  ownerId: string;
  ownerName: string;
  viewerId: string;
  isOwner: boolean;
  canEdit: boolean;
};

export const findPlanner = cache(async (slug: string): Promise<Planner | null> => {
  const me = await requireUser();
  if (slug === "moi" || slug === me.id) {
    return {
      slug: "moi",
      ownerId: me.id,
      ownerName: me.name,
      viewerId: me.id,
      isOwner: true,
      canEdit: true,
    };
  }
  const [row] = await db
    .select({ name: user.name, role: plannerShare.role })
    .from(plannerShare)
    .innerJoin(user, eq(user.id, plannerShare.ownerId))
    .where(and(eq(plannerShare.ownerId, slug), eq(plannerShare.guestId, me.id)));
  if (!row) return null;
  return {
    slug,
    ownerId: slug,
    ownerName: row.name,
    viewerId: me.id,
    isOwner: false,
    canEdit: row.role === "edit",
  };
});

/** Pour les pages : 404 si on n'a pas accès. */
export async function getPlanner(slug: string) {
  return (await findPlanner(slug)) ?? notFound();
}

/** Condition SQL qui cache les éléments privés aux invités. */
export function visibleTo(planner: Planner, isPrivate: PgColumn): SQL | undefined {
  return planner.isOwner ? undefined : eq(isPrivate, false);
}

export function refreshPlanner() {
  revalidatePath("/planner/[planner]", "layout");
}

/** Pour les actions : valide les données, vérifie le droit de modifier, puis rafraîchit. */
export async function editPlanner<S extends z.ZodType>(
  slug: string,
  schema: S,
  input: unknown,
  run: (planner: Planner, data: z.infer<S>) => Promise<ActionResult | void>,
): Promise<ActionResult> {
  const planner = await findPlanner(String(slug));
  if (!planner?.canEdit) return { error: "Tu n’as pas le droit de modifier ce planner." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Saisie invalide" };
  const result = await run(planner, parsed.data);
  refreshPlanner();
  return result ?? {};
}
