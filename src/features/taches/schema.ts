import { boolean, date, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

export const task = pgTable(
  "task",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Qui l'a ajoutée : un invité en modification peut me laisser un pense-bête. */
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    dueDate: date("due_date", { mode: "string" }),
    isPrivate: boolean("is_private").notNull().default(false),
    doneAt: timestamp("done_at", { withTimezone: true }),
    /** Retirée de la liste des terminées, mais encore comptée dans le récap du mois. */
    archived: boolean("archived").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("task_owner_idx").on(t.ownerId, t.doneAt)],
);
