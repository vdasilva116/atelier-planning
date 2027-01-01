import {
  boolean,
  check,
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
import { sql } from "drizzle-orm";
import { user } from "@/lib/db/auth-schema";

export const mealSlot = pgEnum("meal_slot", ["midi", "soir"]);
export type MealSlot = (typeof mealSlot.enumValues)[number];

/** Menu commun à plusieurs personnes, comme un compte joint. */
export const sharedMenu = pgTable("shared_menu", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sharedMenuMember = pgTable(
  "shared_menu_member",
  {
    menuId: uuid("menu_id")
      .notNull()
      .references(() => sharedMenu.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.menuId, t.userId] }),
    index("shared_menu_member_user_idx").on(t.userId),
  ],
);

/** Une ligne est soit à une personne (ownerId), soit à un menu commun (menuId). */
const place = () => ({
  ownerId: text("owner_id").references(() => user.id, { onDelete: "cascade" }),
  menuId: uuid("menu_id").references(() => sharedMenu.id, { onDelete: "cascade" }),
});

/** Un repas par jour et par créneau. */
export const meal = pgTable(
  "meal",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ...place(),
    date: date("date", { mode: "string" }).notNull(),
    slot: mealSlot("slot").notNull(),
    title: text("title").notNull(),
  },
  (t) => [
    uniqueIndex("meal_owner_slot_idx").on(t.ownerId, t.date, t.slot),
    uniqueIndex("meal_menu_slot_idx").on(t.menuId, t.date, t.slot),
    check("meal_place", sql`num_nonnulls(${t.ownerId}, ${t.menuId}) = 1`),
  ],
);

/** Plats favoris, avec leurs ingrédients pour remplir la liste de courses. */
export const dish = pgTable(
  "dish",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    ingredients: jsonb("ingredients").$type<string[]>().notNull().default([]),
  },
  (t) => [uniqueIndex("dish_owner_name_idx").on(t.ownerId, t.name)],
);

export const shoppingItem = pgTable(
  "shopping_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ...place(),
    label: text("label").notNull(),
    done: boolean("done").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("shopping_item_owner_idx").on(t.ownerId),
    index("shopping_item_menu_idx").on(t.menuId),
    check("shopping_item_place", sql`num_nonnulls(${t.ownerId}, ${t.menuId}) = 1`),
  ],
);
