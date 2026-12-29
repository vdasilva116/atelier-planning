import { date, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

/** Total bu par jour, en millilitres. */
export const waterDay = pgTable(
  "water_day",
  {
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    ml: integer("ml").notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.date] })],
);

export const waterGoal = pgTable("water_goal", {
  ownerId: text("owner_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  ml: integer("ml").notNull(),
});
