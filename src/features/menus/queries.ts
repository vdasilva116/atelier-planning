import "server-only";
import { and, asc, between, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { inPlace, type Place } from "./access";
import { dish, meal, shoppingItem } from "./schema";

export function getMeals(place: Place, from: string, to: string) {
  return db
    .select({ date: meal.date, slot: meal.slot, title: meal.title })
    .from(meal)
    .where(and(inPlace(meal, place), between(meal.date, from, to)));
}
export type Meal = Awaited<ReturnType<typeof getMeals>>[number];

/** Plats favoris d'une personne, ou de tous les membres d'un menu commun. */
export function getDishes(ownerIds: string[]) {
  return db
    .select({ id: dish.id, name: dish.name, ingredients: dish.ingredients })
    .from(dish)
    .where(inArray(dish.ownerId, ownerIds))
    .orderBy(asc(dish.name));
}
export type Dish = Awaited<ReturnType<typeof getDishes>>[number];

export function getShoppingList(place: Place) {
  return db
    .select({ id: shoppingItem.id, label: shoppingItem.label, done: shoppingItem.done })
    .from(shoppingItem)
    .where(inPlace(shoppingItem, place))
    .orderBy(asc(shoppingItem.done), asc(shoppingItem.createdAt), asc(shoppingItem.label));
}
export type ShoppingItem = Awaited<ReturnType<typeof getShoppingList>>[number];
