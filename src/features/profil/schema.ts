import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

export type Sex = "femme" | "homme";

/**
 * Infos complémentaires du profil, une ligne par utilisateur.
 * Le nom et l'email restent dans la table `user` gérée par Better Auth.
 * Exemple de table liée à l'utilisateur connecté : copie ce fichier
 * pour tes propres fonctionnalités (scores, repas, courses…).
 */
export const profile = pgTable("profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  bio: text("bio"),
  city: text("city"),
  phone: text("phone"),
  website: text("website"),
  /** null = non précisé. « femme » ouvre le suivi du cycle. Jamais montré aux autres. */
  sex: text("sex").$type<Sex>(),
  /** Les proches voient le suivi du cycle seulement si c'est vrai. */
  cycleShared: boolean("cycle_shared").notNull().default(false),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type Profile = typeof profile.$inferSelect;
