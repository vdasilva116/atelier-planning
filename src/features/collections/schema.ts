import { pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

export type CollectionKind = "films" | "livres";

/** Lien public vers la liste de films ou de livres d'une personne. Pas de ligne = pas partagée. */
export const collectionLink = pgTable(
  "collection_link",
  {
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: text("kind").$type<CollectionKind>().notNull(),
    /** Gardé en clair pour pouvoir recopier le lien. */
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.kind] })],
);
