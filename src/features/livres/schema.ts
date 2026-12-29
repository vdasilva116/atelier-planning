import { date, index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

export const bookStatus = pgEnum("book_status", ["reading", "to_read", "wish", "read"]);
export type BookStatus = (typeof bookStatus.enumValues)[number];

export const book = pgTable(
  "book",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    author: text("author"),
    /** ISBN à 13 chiffres (le code-barres). */
    isbn: text("isbn"),
    /** Numéro de couverture chez Open Library. */
    coverId: integer("cover_id"),
    /** Numéro de la notice BnF, qui donne aussi une couverture. */
    bnfId: text("bnf_id"),
    status: bookStatus("status").notNull(),
    /** Note de 1 à 5, seulement pour un livre lu. */
    rating: integer("rating"),
    finishedOn: date("finished_on", { mode: "string" }),
    note: text("note"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("book_owner_idx").on(t.ownerId)],
);
