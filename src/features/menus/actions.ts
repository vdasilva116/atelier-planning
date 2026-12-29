"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { addDays, startOfWeek } from "@/lib/dates";
import { dateKey, id, requiredText } from "@/lib/validation";
import { editPlanner } from "@/features/planner/access";
import { getDishes, getMeals, getShoppingList } from "./queries";
import { dish, meal, shoppingItem } from "./schema";
import { dishInput, mealInput, missingIngredients } from "./validation";

export async function saveMeal(slug: string, input: unknown) {
  return editPlanner(slug, mealInput, input, async ({ ownerId }, { date, slot, title }) => {
    if (!title) {
      await db
        .delete(meal)
        .where(and(eq(meal.ownerId, ownerId), eq(meal.date, date), eq(meal.slot, slot)));
      return;
    }
    await db
      .insert(meal)
      .values({ ownerId, date, slot, title })
      .onConflictDoUpdate({ target: [meal.ownerId, meal.date, meal.slot], set: { title } });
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

export async function addShoppingItem(slug: string, label: string) {
  const schema = requiredText(80, "Écris ce qu’il faut acheter");
  return editPlanner(slug, schema, label, async ({ ownerId }, valid) => {
    await db.insert(shoppingItem).values({ ownerId, label: valid });
  });
}

/** Ajoute à la liste les ingrédients des plats favoris prévus cette semaine-là. */
export async function shopForWeek(slug: string, day: string) {
  return editPlanner(slug, dateKey, day, async (planner, valid) => {
    const monday = startOfWeek(valid);
    const [meals, dishes, list] = await Promise.all([
      getMeals(planner, monday, addDays(monday, 6)),
      getDishes(planner),
      getShoppingList(planner),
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
    await db
      .insert(shoppingItem)
      .values(labels.map((label) => ({ ownerId: planner.ownerId, label })));
  });
}

export async function toggleShoppingItem(slug: string, itemId: string, done: boolean) {
  const schema = z.object({ itemId: id, done: z.boolean() });
  return editPlanner(slug, schema, { itemId, done }, async ({ ownerId }, data) => {
    await db
      .update(shoppingItem)
      .set({ done: data.done })
      .where(and(eq(shoppingItem.id, data.itemId), eq(shoppingItem.ownerId, ownerId)));
  });
}

export async function clearBoughtItems(slug: string) {
  return editPlanner(slug, z.null(), null, async ({ ownerId }) => {
    await db
      .delete(shoppingItem)
      .where(and(eq(shoppingItem.ownerId, ownerId), eq(shoppingItem.done, true)));
  });
}
