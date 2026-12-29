import { boolean, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

export const yearGoal = pgTable(
  "year_goal",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    title: text("title").notNull(),
    /** Avec un nombre à atteindre (« 12 livres »), ou null pour une simple case à cocher. */
    target: integer("target"),
    unit: text("unit"),
    current: integer("current").notNull().default(0),
    done: boolean("done").notNull().default(false),
    isPrivate: boolean("is_private").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("year_goal_owner_year_idx").on(t.ownerId, t.year)],
);
