"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { addDays, startOfWeek } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { dateKey, id, requiredText } from "@/lib/validation";
import { getContacts } from "@/features/budget/queries";
import { editPlanner, refreshPlanner } from "@/features/planner/access";
import { editMenu, getMenuMembers, inPlace } from "./access";
import { getDishes, getMeals, getShoppingList } from "./queries";
import { dish, meal, sharedMenu, sharedMenuMember, shoppingItem } from "./schema";
import { dishInput, mealInput, missingIngredients } from "./validation";

export async function saveMeal(slug: string, ref: string, input: unknown) {
  return editMenu(slug, ref, mealInput, input, async ({ place }, { date, slot, title }) => {
    if (!title) {
      await db
        .delete(meal)
        .where(and(inPlace(meal, place), eq(meal.date, date), eq(meal.slot, slot)));
      return;
    }
    await db
      .insert(meal)
      .values({ ...place, date, slot, title })
      .onConflictDoUpdate({
        target: [place.menuId ? meal.menuId : meal.ownerId, meal.date, meal.slot],
        set: { title },
      });
  });
}

export async function saveDish(slug: string, dishId: string | null, input: unknown) {
  const schema = z.object({ dishId: id.nullable(), data: dishInput });
  return editPlanner(slug, schema, { dishId, data: input }, async ({ ownerId }, parsed) => {
    const { data } = parsed;
    const [same] = await db
      .select({ id: dish.id })
      .from(dish)
      .where(and(eq(dish.ownerId, ownerId), eq(dish.name, data.name)));
    if (same && same.id !== parsed.dishId) return { error: "Ce plat est déjà dans les favoris" };
    if (parsed.dishId) {
      await db
        .update(dish)
        .set(data)
        .where(and(eq(dish.id, parsed.dishId), eq(dish.ownerId, ownerId)));
    } else {
      await db
        .insert(dish)
        .values({ ownerId, ...data })
        .onConflictDoNothing();
    }
  });
}

export async function deleteDish(slug: string, dishId: string) {
  return editPlanner(slug, id, dishId, async ({ ownerId }, valid) => {
    await db.delete(dish).where(and(eq(dish.id, valid), eq(dish.ownerId, ownerId)));
  });
}

export async function addShoppingItem(slug: string, ref: string, label: string) {
  const schema = requiredText(80, "Écris ce qu’il faut acheter");
  return editMenu(slug, ref, schema, label, async ({ place }, valid) => {
    await db.insert(shoppingItem).values({ ...place, label: valid });
  });
}

/** Ajoute à la liste les ingrédients des plats favoris prévus cette semaine-là. */
export async function shopForWeek(slug: string, ref: string, day: string) {
  return editMenu(slug, ref, dateKey, day, async ({ place }, valid, planner) => {
    const monday = startOfWeek(valid);
    // Dans un menu commun, les favoris de chacun comptent.
    const cooks = place.menuId
      ? (await getMenuMembers(place.menuId)).map((m) => m.id)
      : [planner.ownerId];
    const [meals, dishes, list] = await Promise.all([
      getMeals(place, monday, addDays(monday, 6)),
      getDishes(cooks),
      getShoppingList(place),
    ]);
    const labels = missingIngredients(
      meals,
      dishes,
      list.filter((i) => !i.done).map((i) => i.label),
    );
    if (labels.length === 0) {
      return {
        error:
          "Rien à ajouter : tout est déjà dans la liste, ou les plats prévus n’ont pas d’ingrédients dans les favoris.",
      };
    }
    await db.insert(shoppingItem).values(labels.map((label) => ({ ...place, label })));
  });
}

export async function toggleShoppingItem(slug: string, ref: string, itemId: string, done: boolean) {
  const schema = z.object({ itemId: id, done: z.boolean() });
  return editMenu(slug, ref, schema, { itemId, done }, async ({ place }, data) => {
    await db
      .update(shoppingItem)
      .set({ done: data.done })
      .where(and(eq(shoppingItem.id, data.itemId), inPlace(shoppingItem, place)));
  });
}

/** Retire ce qui est coché, ou toute la liste. */
export async function clearShoppingList(slug: string, ref: string, what: "done" | "all") {
  return editMenu(slug, ref, z.enum(["done", "all"]), what, async ({ place }, valid) => {
    await db
      .delete(shoppingItem)
      .where(
        and(
          inPlace(shoppingItem, place),
          valid === "done" ? eq(shoppingItem.done, true) : undefined,
        ),
      );
  });
}

export async function openSharedMenu(name: string, contactId: string): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = requiredText(40, "Donne un nom au menu").safeParse(name);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const contact = (await getContacts()).find((c) => c.id === contactId);
  if (!contact) return { error: "Choisis une personne avec qui tu partages un planner." };
  await db.transaction(async (tx) => {
    const [menu] = await tx.insert(sharedMenu).values({ name: parsed.data }).returning();
    await tx
      .insert(sharedMenuMember)
      .values([me.id, contact.id].map((userId) => ({ menuId: menu.id, userId })));
  });
  refreshPlanner();
  return {};
}

/** Je quitte le menu commun. Il disparaît avec son dernier membre. */
export async function leaveSharedMenu(menuId: string): Promise<ActionResult> {
  const me = await requireUser();
  const parsed = id.safeParse(menuId);
  if (!parsed.success) return { error: "Menu introuvable" };
  await db.transaction(async (tx) => {
    const left = await tx
      .delete(sharedMenuMember)
      .where(and(eq(sharedMenuMember.menuId, parsed.data), eq(sharedMenuMember.userId, me.id)))
      .returning();
    if (left.length === 0) return;
    const others = await tx
      .select()
      .from(sharedMenuMember)
      .where(eq(sharedMenuMember.menuId, parsed.data));
    if (others.length === 0) await tx.delete(sharedMenu).where(eq(sharedMenu.id, parsed.data));
  });
  refreshPlanner();
  return {};
}
