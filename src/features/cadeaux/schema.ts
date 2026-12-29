import { date, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

export const giftList = pgTable(
  "gift_list",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    date: date("date", { mode: "string" }),
    /** Jeton du lien public. null = liste non partagée. Gardé en clair pour pouvoir recopier le lien. */
    token: text("token").unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("gift_list_owner_idx").on(t.ownerId)],
);

/** ⚠️ Les colonnes reserved… ne doivent jamais arriver jusqu'au propriétaire : c'est la surprise. */
export const giftItem = pgTable(
  "gift_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listId: uuid("list_id")
      .notNull()
      .references(() => giftList.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    priceCents: integer("price_cents"),
    url: text("url"),
    note: text("note"),
    reservedBy: text("reserved_by"),
    /** Empreinte de la clé gardée par le navigateur de la personne, pour pouvoir annuler. */
    reservedKeyHash: text("reserved_key_hash"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("gift_item_list_idx").on(t.listId)],
);
