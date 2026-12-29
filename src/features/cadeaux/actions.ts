"use server";

import { createHash, randomBytes } from "node:crypto";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { id, requiredText } from "@/lib/validation";
import { editPlanner, type Planner } from "@/features/planner/access";
import { giftItem, giftList } from "./schema";
import { giftInput, listInput } from "./validation";

const listOf = (planner: Planner, listId: string) =>
  and(eq(giftList.id, listId), eq(giftList.ownerId, planner.ownerId));
const listsOf = (planner: Planner) =>
  db.select({ id: giftList.id }).from(giftList).where(eq(giftList.ownerId, planner.ownerId));

export async function saveList(slug: string, listId: string | null, input: unknown) {
  const schema = z.object({ listId: id.nullable(), data: listInput });
  return editPlanner(slug, schema, { listId, data: input }, async (planner, parsed) => {
    if (parsed.listId) {
      await db.update(giftList).set(parsed.data).where(listOf(planner, parsed.listId));
    } else {
      await db.insert(giftList).values({ ownerId: planner.ownerId, ...parsed.data });
    }
  });
}

export async function deleteList(slug: string, listId: string) {
  return editPlanner(slug, id, listId, async (planner, valid) => {
    await db.delete(giftList).where(listOf(planner, valid));
  });
}

/** Crée ou coupe le lien public. Seul le propriétaire décide qui peut voir sa liste. */
export async function shareList(listId: string, shared: boolean) {
  const schema = z.object({ listId: id, shared: z.boolean() });
  return editPlanner("moi", schema, { listId, shared }, async (planner, data) => {
    await db
      .update(giftList)
      .set({ token: data.shared ? randomBytes(18).toString("base64url") : null })
      .where(listOf(planner, data.listId));
  });
}

export async function saveGift(
  slug: string,
  listId: string,
  giftId: string | null,
  input: unknown,
) {
  const schema = z.object({ listId: id, giftId: id.nullable(), data: giftInput });
  return editPlanner(slug, schema, { listId, giftId, data: input }, async (planner, parsed) => {
    const [list] = await db
      .select({ id: giftList.id })
      .from(giftList)
      .where(listOf(planner, parsed.listId));
    if (!list) return { error: "Liste introuvable" };
    if (parsed.giftId) {
      await db
        .update(giftItem)
        .set(parsed.data)
        .where(and(eq(giftItem.id, parsed.giftId), eq(giftItem.listId, list.id)));
    } else {
      await db.insert(giftItem).values({ listId: list.id, ...parsed.data });
    }
  });
}

export async function deleteGift(slug: string, giftId: string) {
  return editPlanner(slug, id, giftId, async (planner, valid) => {
    await db
      .delete(giftItem)
      .where(and(eq(giftItem.id, valid), inArray(giftItem.listId, listsOf(planner))));
  });
}

/*
 * Réservations : ces deux actions sont publiques, sans compte.
 * Connaître le lien de la liste (jeton de 144 bits) est la seule condition.
 */
const hash = (key: string) => createHash("sha256").update(key).digest("hex");

async function findShared(token: unknown) {
  if (typeof token !== "string" || !token) return null;
  const [list] = await db
    .select({ id: giftList.id, ownerId: giftList.ownerId })
    .from(giftList)
    .where(eq(giftList.token, token));
  return list ?? null;
}

export async function reserveGift(
  token: string,
  giftId: string,
  name: string,
): Promise<ActionResult & { key?: string }> {
  const parsed = z
    .object({ giftId: id, name: requiredText(40, "Écris ton prénom") })
    .safeParse({ giftId, name });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const list = await findShared(token);
  if (!list) return { error: "Cette liste n’est plus partagée." };
  if ((await getCurrentUser())?.id === list.ownerId) {
    return { error: "C’est ta liste : les réservations sont pour les autres." };
  }
  const key = randomBytes(18).toString("base64url");
  // La condition « pas encore réservé » dans la requête évite les doublons en cas de clics simultanés.
  const [row] = await db
    .update(giftItem)
    .set({ reservedBy: parsed.data.name, reservedKeyHash: hash(key) })
    .where(
      and(
        eq(giftItem.id, parsed.data.giftId),
        eq(giftItem.listId, list.id),
        isNull(giftItem.reservedBy),
      ),
    )
    .returning({ id: giftItem.id });
  refresh();
  return row ? { key } : { error: "Quelqu’un vient de réserver ce cadeau." };
}

export async function cancelGift(
  token: string,
  giftId: string,
  key: string,
): Promise<ActionResult> {
  const list = await findShared(token);
  if (!list || !id.safeParse(giftId).success) return { error: "Cadeau introuvable" };
  const [row] = await db
    .update(giftItem)
    .set({ reservedBy: null, reservedKeyHash: null })
    .where(
      and(
        eq(giftItem.id, giftId),
        eq(giftItem.listId, list.id),
        eq(giftItem.reservedKeyHash, hash(String(key))),
      ),
    )
    .returning({ id: giftItem.id });
  refresh();
  return row ? {} : { error: "Cette réservation ne peut pas être annulée depuis cet appareil." };
}
