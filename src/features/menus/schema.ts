import {
  boolean,
  date,
  index,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

export const mealSlot = pgEnum("meal_slot", ["midi", "soir"]);
export type MealSlot = (typeof mealSlot.enumValues)[number];

const ownerId = () =>
  text("owner_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/** Un repas par jour et par créneau. */
export const meal = pgTable(
  "meal",
  {
    ownerId: ownerId(),
    date: date("date", { mode: "string" }).notNull(),
    slot: mealSlot("slot").notNull(),
    title: text("title").notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.date, t.slot] })],
);

/** Plats favoris, avec leurs ingrédients pour remplir la liste de courses. */
export const dish = pgTable(
  "dish",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: ownerId(),
    name: text("name").notNull(),
    ingredients: jsonb("ingredients").$type<string[]>().notNull().default([]),
  },
  (t) => [uniqueIndex("dish_owner_name_idx").on(t.ownerId, t.name)],
);

export const shoppingItem = pgTable(
  "shopping_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: ownerId(),
    label: text("label").notNull(),
    done: boolean("done").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("shopping_item_owner_idx").on(t.ownerId)],
);
