import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import type { Planner } from "@/features/planner/access";
import { screenTitle } from "./schema";

export function getScreens({ ownerId }: Pick<Planner, "ownerId">) {
  return db
    .select({
      id: screenTitle.id,
      kind: screenTitle.kind,
      tmdbId: screenTitle.tmdbId,
      title: screenTitle.title,
      year: screenTitle.year,
      maker: screenTitle.maker,
      overview: screenTitle.overview,
      minutes: screenTitle.minutes,
      seasons: screenTitle.seasons,
      posterPath: screenTitle.posterPath,
      status: screenTitle.status,
      season: screenTitle.season,
      episode: screenTitle.episode,
      rating: screenTitle.rating,
      liked: screenTitle.liked,
      watchedOn: screenTitle.watchedOn,
      review: screenTitle.review,
    })
    .from(screenTitle)
    .where(eq(screenTitle.ownerId, ownerId))
    .orderBy(sql`${screenTitle.watchedOn} desc nulls last`, desc(screenTitle.createdAt));
}
export type Screen = Awaited<ReturnType<typeof getScreens>>[number];
