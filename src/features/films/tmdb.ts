import { z } from "zod";
import type { ScreenKind } from "./schema";
import type { Sheet } from "./validation";

/**
 * TMDB (themoviedb.org) : titres, résumés et affiches en français. Clé gratuite.
 * Ce fichier prépare les questions et lit les réponses.
 */
const API = "https://api.themoviedb.org/3";
const SHOWN = 12;

/** TMDB donne deux clés au choix : une longue (« jeton ») et une courte. Les deux marchent. */
export function tmdbRequest(path: string, params: Record<string, string>, key: string) {
  const url = new URL(API + path);
  url.search = new URLSearchParams({ language: "fr-FR", ...params }).toString();
  const isToken = key.length > 40;
  if (!isToken) url.searchParams.set("api_key", key);
  return { url, headers: isToken ? { Authorization: `Bearer ${key}` } : undefined };
}

const text = z.string().nullish();
const work = z.object({
  id: z.number().int(),
  media_type: z.string().optional(),
  title: text,
  name: text,
  release_date: text,
  first_air_date: text,
  overview: text,
  poster_path: text,
});
type Work = z.infer<typeof work>;

function toSheet(kind: ScreenKind, w: Work): Sheet | null {
  const title = (kind === "movie" ? w.title : w.name)?.trim();
  if (!title) return null;
  const year = Number((kind === "movie" ? w.release_date : w.first_air_date)?.slice(0, 4));
  return {
    kind,
    tmdbId: w.id,
    title: title.slice(0, 300),
    year: year || null,
    maker: null,
    overview: w.overview?.trim().slice(0, 3000) || null,
    minutes: null,
    seasons: null,
    posterPath: /^\/[\w-]{1,100}\.(jpg|png)$/.test(w.poster_path ?? "") ? w.poster_path! : null,
  };
}

const search = z.object({
  results: z.array(work.extend({ known_for: z.array(work).optional() })),
});

/** Films et séries trouvés. Pour une personne (« Miyazaki »), ses œuvres connues. */
export function readSearch(json: unknown): Sheet[] {
  const seen = new Set<string>();
  return search
    .parse(json)
    .results.flatMap((r) => (r.media_type === "person" ? (r.known_for ?? []) : [r]))
    .flatMap((w) => {
      const kind = w.media_type;
      if (kind !== "movie" && kind !== "tv") return [];
      const key = `${kind}${w.id}`;
      const sheet = toSheet(kind, w);
      if (!sheet || seen.has(key)) return [];
      seen.add(key);
      return [sheet];
    })
    .slice(0, SHOWN);
}

const details = work.extend({
  runtime: z.number().nullish(),
  number_of_seasons: z.number().nullish(),
  created_by: z.array(z.object({ name: z.string() })).optional(),
  credits: z
    .object({ crew: z.array(z.object({ name: z.string(), job: z.string().optional() })) })
    .optional(),
});

/** Fiche complète, avec la réalisation (film) ou la création (série). */
export function readDetails(kind: ScreenKind, json: unknown): Sheet | null {
  const d = details.parse(json);
  const sheet = toSheet(kind, d);
  if (!sheet) return null;
  const makers =
    kind === "movie" ? d.credits?.crew.filter((c) => c.job === "Director") : d.created_by;
  return {
    ...sheet,
    maker: makers?.length
      ? makers
          .map((m) => m.name)
          .join(", ")
          .slice(0, 200)
      : null,
    minutes: (kind === "movie" && d.runtime) || null,
    seasons: (kind === "tv" && d.number_of_seasons) || null,
  };
}
