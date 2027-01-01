import { date, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";
import type { Repeat, Verdict } from "./rules";

const ownerId = () =>
  text("owner_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const pet = pgTable(
  "pet",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: ownerId(),
    name: text("name").notNull(),
    species: text("species").notNull(),
    birthDate: date("birth_date", { mode: "string" }),
    /** Vétérinaire, numéro de puce, allergies… */
    note: text("note"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("pet_owner_idx").on(t.ownerId)],
);

/** null = pour tous les animaux. */
const petId = () => uuid("pet_id").references(() => pet.id, { onDelete: "cascade" });

/** Croquettes, pâtée, litière… */
export const petSupply = pgTable(
  "pet_supply",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: ownerId(),
    petId: petId(),
    name: text("name").notNull(),
    /** Marque, goût, taille du sac. */
    detail: text("detail"),
    /** Durée d'un paquet en jours, ou null si on ne la suit pas. */
    lastsDays: integer("lasts_days"),
    startedOn: date("started_on", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("pet_supply_owner_idx").on(t.ownerId)],
);

/** Vaccin, vermifuge, toilettage, litière à changer… */
export const petCare = pgTable(
  "pet_care",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: ownerId(),
    petId: petId(),
    title: text("title").notNull(),
    /** null = une seule fois. */
    repeat: text("repeat").$type<Repeat>(),
    /** null = soin unique déjà fait. */
    nextOn: date("next_on", { mode: "string" }),
    lastDoneOn: date("last_done_on", { mode: "string" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("pet_care_owner_idx").on(t.ownerId)],
);

/** Ce que les animaux aiment manger, ou pas. */
export const petTaste = pgTable(
  "pet_taste",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: ownerId(),
    petId: petId(),
    name: text("name").notNull(),
    verdict: text("verdict").$type<Verdict>().notNull(),
    note: text("note"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("pet_taste_owner_idx").on(t.ownerId)],
);
