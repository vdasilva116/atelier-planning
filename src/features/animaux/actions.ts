"use server";

import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { todayKey } from "@/lib/dates";
import { id } from "@/lib/validation";
import { shoppingItem } from "@/features/menus/schema";
import { editPlanner } from "@/features/planner/access";
import { nextCare, restart, shoppingLabel } from "./rules";
import { pet, petCare, petSupply, petTaste } from "./schema";
import { careInput, petInput, supplyInput, tasteInput } from "./validation";

const UNKNOWN_PET = { error: "Cet animal n’existe plus." };

/** L'animal choisi doit être dans ce planner (null = pour tous). */
async function isPetOf(ownerId: string, petId: string | null) {
  if (!petId) return true;
  const rows = await db
    .select({ id: pet.id })
    .from(pet)
    .where(and(eq(pet.id, petId), eq(pet.ownerId, ownerId)));
  return rows.length > 0;
}

const ownSupply = (ownerId: string, supplyId: string) =>
  and(eq(petSupply.id, supplyId), eq(petSupply.ownerId, ownerId));
const ownCare = (ownerId: string, careId: string) =>
  and(eq(petCare.id, careId), eq(petCare.ownerId, ownerId));
const ownTaste = (ownerId: string, tasteId: string) =>
  and(eq(petTaste.id, tasteId), eq(petTaste.ownerId, ownerId));
/** Article encore à acheter, sans tenir compte des majuscules. */
const toBuy = (ownerId: string, label: string) =>
  and(
    eq(shoppingItem.ownerId, ownerId),
    eq(shoppingItem.done, false),
    eq(sql`lower(${shoppingItem.label})`, label.toLowerCase()),
  );

/** Ajoute à la liste perso, sauf si l'article y est déjà. */
async function addToShopping(ownerId: string, label: string) {
  if ((await db.$count(shoppingItem, toBuy(ownerId, label))) > 0) return;
  await db.insert(shoppingItem).values({ ownerId, label });
}

export async function savePet(slug: string, petId: string | null, input: unknown) {
  const schema = z.object({ petId: id.nullable(), data: petInput });
  return editPlanner(slug, schema, { petId, data: input }, async ({ ownerId }, parsed) => {
    if (parsed.petId) {
      await db
        .update(pet)
        .set(parsed.data)
        .where(and(eq(pet.id, parsed.petId), eq(pet.ownerId, ownerId)));
    } else {
      await db.insert(pet).values({ ownerId, ...parsed.data });
    }
  });
}

export async function deletePet(slug: string, petId: string) {
  return editPlanner(slug, id, petId, async ({ ownerId }, valid) => {
    await db.delete(pet).where(and(eq(pet.id, valid), eq(pet.ownerId, ownerId)));
  });
}

export async function saveSupply(slug: string, supplyId: string | null, input: unknown) {
  const schema = z.object({ supplyId: id.nullable(), data: supplyInput });
  return editPlanner(slug, schema, { supplyId, data: input }, async ({ ownerId }, parsed) => {
    if (!(await isPetOf(ownerId, parsed.data.petId))) return UNKNOWN_PET;
    if (parsed.supplyId) {
      await db.update(petSupply).set(parsed.data).where(ownSupply(ownerId, parsed.supplyId));
    } else {
      await db.insert(petSupply).values({ ownerId, ...parsed.data });
    }
  });
}

export async function deleteSupply(slug: string, supplyId: string) {
  return editPlanner(slug, id, supplyId, async ({ ownerId }, valid) => {
    await db.delete(petSupply).where(ownSupply(ownerId, valid));
  });
}

/** Nouveau paquet : la réserve repart, et l'article est coché dans les courses. */
export async function restockSupply(slug: string, supplyId: string) {
  return editPlanner(slug, id, supplyId, async ({ ownerId }, valid) => {
    const [supply] = await db.select().from(petSupply).where(ownSupply(ownerId, valid));
    if (!supply) return;
    await db
      .update(petSupply)
      .set({ startedOn: restart(supply, todayKey()) })
      .where(ownSupply(ownerId, valid));
    await db
      .update(shoppingItem)
      .set({ done: true })
      .where(toBuy(ownerId, shoppingLabel(supply)));
  });
}

export async function shopForSupply(slug: string, supplyId: string) {
  return editPlanner(slug, id, supplyId, async ({ ownerId }, valid) => {
    const [supply] = await db.select().from(petSupply).where(ownSupply(ownerId, valid));
    if (supply) await addToShopping(ownerId, shoppingLabel(supply));
  });
}

export async function saveTaste(slug: string, tasteId: string | null, input: unknown) {
  const schema = z.object({ tasteId: id.nullable(), data: tasteInput });
  return editPlanner(slug, schema, { tasteId, data: input }, async ({ ownerId }, parsed) => {
    if (!(await isPetOf(ownerId, parsed.data.petId))) return UNKNOWN_PET;
    if (parsed.tasteId) {
      await db.update(petTaste).set(parsed.data).where(ownTaste(ownerId, parsed.tasteId));
    } else {
      await db.insert(petTaste).values({ ownerId, ...parsed.data });
    }
  });
}

export async function deleteTaste(slug: string, tasteId: string) {
  return editPlanner(slug, id, tasteId, async ({ ownerId }, valid) => {
    await db.delete(petTaste).where(ownTaste(ownerId, valid));
  });
}

export async function shopForTaste(slug: string, tasteId: string) {
  return editPlanner(slug, id, tasteId, async ({ ownerId }, valid) => {
    const [taste] = await db.select().from(petTaste).where(ownTaste(ownerId, valid));
    if (taste) await addToShopping(ownerId, taste.name);
  });
}

export async function saveCare(slug: string, careId: string | null, input: unknown) {
  const schema = z.object({ careId: id.nullable(), data: careInput });
  return editPlanner(slug, schema, { careId, data: input }, async ({ ownerId }, parsed) => {
    if (!(await isPetOf(ownerId, parsed.data.petId))) return UNKNOWN_PET;
    if (parsed.careId) {
      await db.update(petCare).set(parsed.data).where(ownCare(ownerId, parsed.careId));
    } else {
      await db.insert(petCare).values({ ownerId, ...parsed.data });
    }
  });
}

export async function deleteCare(slug: string, careId: string) {
  return editPlanner(slug, id, careId, async ({ ownerId }, valid) => {
    await db.delete(petCare).where(ownCare(ownerId, valid));
  });
}

/** Soin fait aujourd'hui : on calcule la prochaine date. */
export async function doCare(slug: string, careId: string) {
  return editPlanner(slug, id, careId, async ({ ownerId }, valid) => {
    const [care] = await db.select().from(petCare).where(ownCare(ownerId, valid));
    if (!care) return;
    const today = todayKey();
    await db
      .update(petCare)
      .set({ lastDoneOn: today, nextOn: nextCare(care.repeat, today) })
      .where(ownCare(ownerId, valid));
  });
}
