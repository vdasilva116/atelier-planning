import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";
import type { MonthChange } from "./money";

export const entryKind = pgEnum("budget_entry_kind", ["expense", "income"]);
export type EntryKind = (typeof entryKind.enumValues)[number];

/**
 * ownerId rempli = budget personnel (un seul par personne).
 * ownerId null = compte joint : ses titulaires sont dans budget_account_member.
 */
export const budgetAccount = pgTable("budget_account", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id")
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

const accountId = () =>
  uuid("account_id")
    .notNull()
    .references(() => budgetAccount.id, { onDelete: "cascade" });

export const budgetAccountMember = pgTable(
  "budget_account_member",
  {
    accountId: accountId(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.userId] }),
    index("budget_account_member_user_idx").on(t.userId),
  ],
);

export const budgetCategory = pgTable(
  "budget_category",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: accountId(),
    name: text("name").notNull(),
    /** Plafond mensuel en centimes, null = pas de plafond. */
    limitCents: integer("limit_cents"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("budget_category_account_idx").on(t.accountId)],
);

const line = {
  kind: entryKind("kind").notNull(),
  label: text("label").notNull(),
  amountCents: integer("amount_cents").notNull(),
  isPrivate: boolean("is_private").notNull().default(false),
};

export const budgetEntry = pgTable(
  "budget_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: accountId(),
    categoryId: uuid("category_id").references(() => budgetCategory.id, { onDelete: "set null" }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    ...line,
    date: date("date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("budget_entry_account_date_idx").on(t.accountId, t.date)],
);

/**
 * Charge ou revenu fixe. Rien n'est recopié chaque mois : la ligne est calculée
 * à l'affichage pour chaque mois entre startMonth et endMonth (« 2027-01 »).
 */
export const budgetRecurring = pgTable(
  "budget_recurring",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: accountId(),
    categoryId: uuid("category_id").references(() => budgetCategory.id, { onDelete: "set null" }),
    ...line,
    dayOfMonth: integer("day_of_month").notNull(),
    startMonth: text("start_month").notNull(),
    endMonth: text("end_month"),
    /** Mois où la ligne est différente des autres : « 2027-01 » → ce qui change. */
    changes: jsonb("changes").$type<Record<string, MonthChange>>().notNull().default({}),
  },
  (t) => [index("budget_recurring_account_idx").on(t.accountId)],
);
