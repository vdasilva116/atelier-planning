import { index, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

/**
 * Chaque utilisateur a un seul planner : le sien. Son identifiant est donc
 * simplement l'id de l'utilisateur, et ces tables ne décrivent que le partage.
 */
export const shareRole = pgEnum("share_role", ["read", "edit"]);
export type ShareRole = (typeof shareRole.enumValues)[number];

/** « guest » a accès au planner de « owner ». Le partage va dans un seul sens. */
export const plannerShare = pgTable(
  "planner_share",
  {
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    guestId: text("guest_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: shareRole("role").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.ownerId, t.guestId] }),
    index("planner_share_guest_idx").on(t.guestId),
  ],
);

/** Lien d'invitation, utilisable une fois. On ne garde que l'empreinte du jeton. */
export const plannerInvite = pgTable(
  "planner_invite",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: shareRole("role").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("planner_invite_owner_idx").on(t.ownerId)],
);
