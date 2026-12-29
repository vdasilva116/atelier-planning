import {
  boolean,
  date,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";
import type { CalendarColor } from "./colors";

/** local = géré dans l'app ; link = abonnement iCal ; file = fichier .ics importé. */
export const calendarKind = pgEnum("calendar_kind", ["local", "link", "file"]);
export const recurrence = pgEnum("event_recurrence", [
  "none",
  "daily",
  "weekly",
  "biweekly",
  "monthly",
  "yearly",
]);
export type Recurrence = (typeof recurrence.enumValues)[number];

export const calendar = pgTable(
  "calendar",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").$type<CalendarColor>().notNull(),
    kind: calendarKind("kind").notNull(),
    /** Lien iCal. Il donne souvent accès sans mot de passe : ne jamais l'envoyer au navigateur. */
    url: text("url"),
    isPrivate: boolean("is_private").notNull().default(false),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("calendar_owner_idx").on(t.ownerId)],
);

/**
 * Dates et heures en heure locale (Europe/Paris) : un cours à 8 h reste à 8 h
 * après le changement d'heure. startTime null = toute la journée (fin incluse).
 */
const when = {
  startDate: date("start_date", { mode: "string" }).notNull(),
  startTime: text("start_time"),
  endDate: date("end_date", { mode: "string" }).notNull(),
  endTime: text("end_time"),
};

export const event = pgTable(
  "event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** null = « Mon agenda », l'agenda par défaut. */
    calendarId: uuid("calendar_id").references(() => calendar.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    location: text("location"),
    notes: text("notes"),
    ...when,
    recurrence: recurrence("recurrence").notNull().default("none"),
    until: date("until", { mode: "string" }),
    /** Dates retirées d'une série. */
    skipped: jsonb("skipped").$type<string[]>().notNull().default([]),
    isPrivate: boolean("is_private").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("event_owner_start_idx").on(t.ownerId, t.startDate)],
);

/** Événements venant d'un agenda iCal, déjà dépliés. Remplacés à chaque mise à jour. */
export const importedEvent = pgTable(
  "imported_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    calendarId: uuid("calendar_id")
      .notNull()
      .references(() => calendar.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    location: text("location"),
    notes: text("notes"),
    ...when,
  },
  (t) => [index("imported_event_calendar_start_idx").on(t.calendarId, t.startDate)],
);

export type EventRow = typeof event.$inferSelect;
export type ImportedEventInput = Omit<typeof importedEvent.$inferInsert, "id" | "calendarId">;
