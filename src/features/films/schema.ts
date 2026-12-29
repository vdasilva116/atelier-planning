import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "@/lib/db/auth-schema";

export const screenKind = pgEnum("screen_kind", ["movie", "tv"]);
export type ScreenKind = (typeof screenKind.enumValues)[number];
export const screenStatus = pgEnum("screen_status", ["watching", "to_watch", "watched"]);
export type ScreenStatus = (typeof screenStatus.enumValues)[number];

/** Films et séries. */
export const screenTitle = pgTable(
  "screen_title",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    kind: screenKind("kind").notNull(),
    /** Numéro chez TMDB, ou null si la fiche a été remplie à la main. */
    tmdbId: integer("tmdb_id"),
    title: text("title").notNull(),
    year: integer("year"),
    /** Réalisation d'un film, création d'une série. */
    maker: text("maker"),
    overview: text("overview"),
    /** Durée d'un film. */
    minutes: integer("minutes"),
    /** Nombre de saisons d'une série. */
    seasons: integer("seasons"),
    posterPath: text("poster_path"),
    status: screenStatus("status").notNull(),
    /** Où j'en suis dans une série en cours. */
    season: integer("season"),
    episode: integer("episode"),
    /** Note en demi-étoiles, de 1 à 10. */
    rating: integer("rating"),
    liked: boolean("liked").notNull().default(false),
    watchedOn: date("watched_on", { mode: "string" }),
    review: text("review"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("screen_title_owner_idx").on(t.ownerId)],
);
