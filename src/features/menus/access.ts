import "server-only";
import { and, asc, eq, inArray, ne } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { findPlanner, type Planner, refreshPlanner } from "@/features/planner/access";
import { sharedMenu, sharedMenuMember } from "./schema";
import { menuRef } from "./validation";

/** Où sont rangés des repas et des courses : chez une personne, ou dans un menu commun. */
export type Place = { ownerId: string; menuId: null } | { ownerId: null; menuId: string };
export type MenuAccess = { ref: string; name: string; canEdit: boolean; place: Place };

export const personal = ({ ownerId }: Pick<Planner, "ownerId">): Place => ({
  ownerId,
  menuId: null,
});
export const inPlace = (table: { ownerId: PgColumn; menuId: PgColumn }, place: Place) =>
  place.menuId ? eq(table.menuId, place.menuId) : eq(table.ownerId, place.ownerId!);

/**
 * Comme pour un compte joint : un menu commun n'apparaît que si la personne
 * connectée en fait partie, même quand elle a accès au planner de l'autre.
 */
export async function getSharedMenus(planner: Planner) {
  const mine = db
    .select({ id: sharedMenuMember.menuId })
    .from(sharedMenuMember)
    .where(eq(sharedMenuMember.userId, planner.viewerId));
  return db
    .select({ id: sharedMenu.id, name: sharedMenu.name })
    .from(sharedMenu)
    .innerJoin(sharedMenuMember, eq(sharedMenuMember.menuId, sharedMenu.id))
    .where(and(eq(sharedMenuMember.userId, planner.ownerId), inArray(sharedMenu.id, mine)))
    .orderBy(asc(sharedMenu.createdAt));
}

export function getMenuMembers(menuId: string, exceptId?: string) {
  return db
    .select({ id: user.id, name: user.name })
    .from(sharedMenuMember)
    .innerJoin(user, eq(user.id, sharedMenuMember.userId))
    .where(and(eq(sharedMenuMember.menuId, menuId), exceptId ? ne(user.id, exceptId) : undefined));
}

export async function findMenu(planner: Planner, ref: string): Promise<MenuAccess | null> {
  if (ref === "perso") {
    return { ref, name: "Perso", canEdit: planner.canEdit, place: personal(planner) };
  }
  const menu = (await getSharedMenus(planner)).find((m) => m.id === ref);
  // Membre = droits complets, quel que soit le rôle sur le planner.
  return menu
    ? { ref, name: menu.name, canEdit: true, place: { ownerId: null, menuId: menu.id } }
    : null;
}

/** Même principe que editPlanner, mais pour un menu. */
export async function editMenu<S extends z.ZodType>(
  slug: string,
  ref: string,
  schema: S,
  input: unknown,
  run: (menu: MenuAccess, data: z.infer<S>, planner: Planner) => Promise<ActionResult | void>,
): Promise<ActionResult> {
  const planner = await findPlanner(String(slug));
  const validRef = menuRef.safeParse(ref);
  const menu = planner && validRef.success ? await findMenu(planner, validRef.data) : null;
  if (!planner || !menu?.canEdit) return { error: "Tu n’as pas le droit de modifier ce menu." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Saisie invalide" };
  const result = await run(menu, parsed.data, planner);
  refreshPlanner();
  return result ?? {};
}
