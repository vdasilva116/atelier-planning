import { boolean, date, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

export const workout = pgTable(
  "workout",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    activity: text("activity").notNull(),
    minutes: integer("minutes").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    note: text("note"),
    isPrivate: boolean("is_private").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("workout_owner_date_idx").on(t.ownerId, t.date)],
);

export const sportGoal = pgTable("sport_goal", {
  ownerId: text("owner_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  perWeek: integer("per_week").notNull(),
});
