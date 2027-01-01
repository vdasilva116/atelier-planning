import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { personal } from "@/features/menus/access";
import { getShoppingList } from "@/features/menus/queries";
import type { Planner } from "@/features/planner/access";
import { addDays } from "@/lib/dates";
import { daysLeft, LOW_DAYS, shoppingLabel, SOON_DAYS } from "./rules";
import { pet, petCare, petSupply, petTaste } from "./schema";
import type { Species } from "./validation";

export async function getPets(planner: Planner, today: string) {
  const [pets, supplies, cares, tastes, shopping] = await Promise.all([
    db
      .select({
        id: pet.id,
        name: pet.name,
        species: sql<Species>`${pet.species}`,
        birthDate: pet.birthDate,
        note: pet.note,
      })
      .from(pet)
      .where(eq(pet.ownerId, planner.ownerId))
      .orderBy(asc(pet.createdAt)),
    db
      .select({
        id: petSupply.id,
        petId: petSupply.petId,
        name: petSupply.name,
        detail: petSupply.detail,
        lastsDays: petSupply.lastsDays,
        startedOn: petSupply.startedOn,
      })
      .from(petSupply)
      .where(eq(petSupply.ownerId, planner.ownerId))
      .orderBy(asc(petSupply.createdAt)),
    db
      .select({
        id: petCare.id,
        petId: petCare.petId,
        title: petCare.title,
        repeat: petCare.repeat,
        nextOn: petCare.nextOn,
        lastDoneOn: petCare.lastDoneOn,
      })
      .from(petCare)
      .where(eq(petCare.ownerId, planner.ownerId))
      .orderBy(sql`${petCare.nextOn} asc nulls last`, asc(petCare.createdAt)),
    db
      .select({
        id: petTaste.id,
        petId: petTaste.petId,
        name: petTaste.name,
        verdict: petTaste.verdict,
        note: petTaste.note,
      })
      .from(petTaste)
      .where(eq(petTaste.ownerId, planner.ownerId))
      .orderBy(asc(petTaste.name)),
    getShoppingList(personal(planner)),
  ]);
  const toBuy = new Set(shopping.filter((i) => !i.done).map((i) => i.label.toLowerCase()));
  return {
    pets,
    cares,
    tastes: tastes.map((t) => ({ ...t, inShoppingList: toBuy.has(t.name.toLowerCase()) })),
    // Ce qui se termine en premier remonte.
    supplies: supplies
      .map((s) => ({
        ...s,
        left: daysLeft(s, today),
        inShoppingList: toBuy.has(shoppingLabel(s).toLowerCase()),
      }))
      .sort((a, b) => (a.left ?? Infinity) - (b.left ?? Infinity) || 0),
  };
}
export type Pets = Awaited<ReturnType<typeof getPets>>;
export type Pet = Pets["pets"][number];
export type Supply = Pets["supplies"][number];
export type Taste = Pets["tastes"][number];
export type Care = Pets["cares"][number];

/** Pour l'accueil : ce qui presse. */
export async function getPetAlerts(planner: Planner, today: string) {
  const { pets, supplies, cares } = await getPets(planner, today);
  const soon = addDays(today, SOON_DAYS);
  return {
    pets,
    supplies: supplies.filter((s) => s.left !== null && s.left <= LOW_DAYS),
    cares: cares.filter((c) => c.nextOn !== null && c.nextOn <= soon),
  };
}
