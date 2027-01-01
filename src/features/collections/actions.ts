"use server";

import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { editPlanner } from "@/features/planner/access";
import { collectionLink, type CollectionKind } from "./schema";

/** Crée ou coupe le lien public de ma liste. Toujours la mienne, jamais celle d'un autre. */
export async function shareCollection(kind: CollectionKind, shared: boolean) {
  const schema = z.object({ kind: z.enum(["films", "livres"]), shared: z.boolean() });
  return editPlanner("moi", schema, { kind, shared }, async ({ ownerId }, data) => {
    if (data.shared) {
      await db
        .insert(collectionLink)
        .values({ ownerId, kind: data.kind, token: randomBytes(18).toString("base64url") })
        .onConflictDoNothing();
    } else {
      await db
        .delete(collectionLink)
        .where(and(eq(collectionLink.ownerId, ownerId), eq(collectionLink.kind, data.kind)));
    }
  });
}
