import { z } from "zod";
import { optionalDateKey, optionalText, requiredText } from "@/lib/validation";

/** Dans l'ordre d'affichage. */
export const STATUSES = { watching: "En cours", to_watch: "À voir", watched: "Vus" } as const;
export const KINDS = { movie: "Film", tv: "Série" } as const;

const optionalInt = (min: number, max: number, message: string) =>
  z.preprocess(
    (v) => (v === "" || v == null ? null : Number(v)),
    z.number(message).int(message).min(min, message).max(max, message).nullable(),
  );

export const kindInput = z.enum(["movie", "tv"]);
export const tmdbIdInput = z.number().int().positive().max(2_000_000_000);

/** La fiche, telle que TMDB la donne ou telle qu'on la remplit à la main. */
const sheet = {
  kind: kindInput,
  tmdbId: tmdbIdInput.nullable(),
  title: requiredText(300, "Donne le titre"),
  year: optionalInt(1870, 2200, "Année invalide"),
  maker: optionalText(200),
  overview: optionalText(3000),
  minutes: optionalInt(1, 2000, "Durée invalide"),
  seasons: optionalInt(1, 200, "Nombre de saisons invalide"),
  /** Un simple nom de fichier : l'adresse complète est construite par l'app. */
  posterPath: z
    .string()
    .regex(/^\/[\w-]{1,100}\.(jpg|png)$/)
    .nullable(),
};
export type Sheet = z.infer<z.ZodObject<typeof sheet>>;

export const screenInput = z
  .object({
    ...sheet,
    status: z.enum(["watching", "to_watch", "watched"]),
    season: optionalInt(1, 200, "Saison invalide"),
    episode: optionalInt(1, 5000, "Épisode invalide"),
    rating: z.number().int().min(1).max(10).nullable(),
    liked: z.boolean(),
    watchedOn: optionalDateKey,
    review: optionalText(4000),
  })
  .refine((s) => s.kind === "tv" || s.status !== "watching", "Un film est à voir ou vu")
  // Chaque information n'a de sens que dans un état.
  .transform((s) => ({
    ...s,
    ...(s.status !== "watching" && { season: null, episode: null }),
    ...(s.status !== "watched" && { rating: null, liked: false, watchedOn: null }),
  }));

/** 7 → « ★★★½ ». */
export const starText = (rating: number) =>
  "★".repeat(Math.floor(rating / 2)) + (rating % 2 ? "½" : "");
export const ratingLabel = (rating: number) => `${String(rating / 2).replace(".", ",")} sur 5`;

/** Toucher une étoile : entière, puis demie, puis plus de note. */
export function nextRating(current: number | null, star: number) {
  if (current === star * 2) return star * 2 - 1;
  if (current === star * 2 - 1) return null;
  return star * 2;
}

/** « S2 É4 », ou null si rien n'est noté. */
export const progressText = (s: { season: number | null; episode: number | null }) =>
  [s.season && `S${s.season}`, s.episode && `É${s.episode}`].filter(Boolean).join(" ") || null;
