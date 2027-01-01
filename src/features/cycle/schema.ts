import { date, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";
import type { Flow, Symptom } from "./rules";

const ownerId = () =>
  text("owner_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/** Une période de règles. Fin vide = en cours, ou fin pas notée. */
export const period = pgTable(
  "period",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: ownerId(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("period_owner_start_idx").on(t.ownerId, t.startDate)],
);

/** Ce qui est noté un jour donné. Toujours réservé à la personne concernée. */
export const cycleDay = pgTable(
  "cycle_day",
  {
    ownerId: ownerId(),
    date: date("date", { mode: "string" }).notNull(),
    flow: text("flow").$type<Flow>(),
    symptoms: text("symptoms").array().$type<Symptom[]>().notNull().default([]),
    note: text("note"),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.date] })],
);
