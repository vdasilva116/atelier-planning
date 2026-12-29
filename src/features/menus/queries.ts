import "server-only";
import { and, asc, between, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import type { Planner } from "@/features/planner/access";
import { dish, meal, shoppingItem } from "./schema";

export function getMeals(planner: Planner, from: string, to: string) {
  return db
    .select({ date: meal.date, slot: meal.slot, title: meal.title })
    .from(meal)
    .where(and(eq(meal.ownerId, planner.ownerId), between(meal.date, from, to)));
}
export type Meal = Awaited<ReturnType<typeof getMeals>>[number];

export function getDishes(planner: Planner) {
  return db
    .select({ id: dish.id, name: dish.name, ingredients: dish.ingredients })
    .from(dish)
    .where(eq(dish.ownerId, planner.ownerId))
    .orderBy(asc(dish.name));
}
export type Dish = Awaited<ReturnType<typeof getDishes>>[number];

export function getShoppingList(planner: Planner) {
  return db
    .select({ id: shoppingItem.id, label: shoppingItem.label, done: shoppingItem.done })
    .from(shoppingItem)
    .where(eq(shoppingItem.ownerId, planner.ownerId))
    .orderBy(asc(shoppingItem.done), asc(shoppingItem.createdAt), asc(shoppingItem.label));
}
export type ShoppingItem = Awaited<ReturnType<typeof getShoppingList>>[number];
