"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { id } from "@/lib/validation";
import { editPlanner } from "@/features/planner/access";
import { screenTitle } from "./schema";
import { readDetails, readSearch, tmdbRequest } from "./tmdb";
import { kindInput, screenInput, type Sheet, tmdbIdInput } from "./validation";

export async function saveScreen(slug: string, screenId: string | null, input: unknown) {
  const schema = z.object({ screenId: id.nullable(), data: screenInput });
  return editPlanner(slug, schema, { screenId, data: input }, async ({ ownerId }, parsed) => {
    if (parsed.screenId) {
      await db
        .update(screenTitle)
        .set(parsed.data)
        .where(and(eq(screenTitle.id, parsed.screenId), eq(screenTitle.ownerId, ownerId)));
    } else {
      await db.insert(screenTitle).values({ ownerId, ...parsed.data });
    }
  });
}

export async function deleteScreen(slug: string, screenId: string) {
  return editPlanner(slug, id, screenId, async ({ ownerId }, valid) => {
    await db
      .delete(screenTitle)
      .where(and(eq(screenTitle.id, valid), eq(screenTitle.ownerId, ownerId)));
  });
}

const DOWN = "TMDB ne répond pas. Réessaie, ou remplis la fiche à la main.";
const NO_KEY =
  "La recherche n’est pas encore activée : il manque la clé TMDB. Tu peux remplir la fiche à la main.";

async function askTmdb(path: string, params: Record<string, string>) {
  const { url, headers } = tmdbRequest(path, params, env.TMDB_KEY!);
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(8_000) });
  // L'adresse peut contenir la clé : on n'écrit que le code dans les journaux.
  if (!response.ok) throw new Error(`TMDB a répondu ${response.status}`);
  return response.json();
}

/** Cherche en français. Seul le texte cherché est envoyé à TMDB. */
export async function searchScreens(input: string): Promise<ActionResult & { found?: Sheet[] }> {
  await requireUser();
  const query = String(input).trim().slice(0, 200);
  if (!query) return { error: "Écris un titre" };
  if (!env.TMDB_KEY) return { error: NO_KEY };
  try {
    return {
      found: readSearch(await askTmdb("/search/multi", { query, include_adult: "false" })),
    };
  } catch (e) {
    console.error("Recherche TMDB :", e instanceof Error ? e.message : "échec");
    return { error: DOWN };
  }
}

/** Complète la fiche choisie (réalisation, durée, saisons). */
export async function getScreenSheet(
  kind: string,
  tmdbId: number,
): Promise<ActionResult & { sheet?: Sheet | null }> {
  await requireUser();
  const valid = z.object({ kind: kindInput, tmdbId: tmdbIdInput }).safeParse({ kind, tmdbId });
  if (!valid.success || !env.TMDB_KEY) return { error: DOWN };
  try {
    const path = `/${valid.data.kind}/${valid.data.tmdbId}`;
    const json = await askTmdb(path, { append_to_response: "credits" });
    return { sheet: readDetails(valid.data.kind, json) };
  } catch (e) {
    console.error("Fiche TMDB :", e instanceof Error ? e.message : "échec");
    return { error: DOWN };
  }
}
