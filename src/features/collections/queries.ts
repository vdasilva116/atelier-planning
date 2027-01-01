import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { getScreens } from "@/features/films/queries";
import { getBooks } from "@/features/livres/queries";
import type { Planner } from "@/features/planner/access";
import { collectionLink, type CollectionKind } from "./schema";

/** Adresse publique de ma liste. Les invités ne la reçoivent pas : c'est à moi de l'envoyer. */
export async function getCollectionPath(planner: Planner, kind: CollectionKind) {
  if (!planner.isOwner) return null;
  const [link] = await db
    .select({ token: collectionLink.token })
    .from(collectionLink)
    .where(and(eq(collectionLink.ownerId, planner.ownerId), eq(collectionLink.kind, kind)));
  return link ? `/collection/${link.token}` : null;
}

/** Liste ouverte par son lien, sans compte. Les avis et les notes écrites n'en sortent jamais. */
export async function getPublicCollection(token: string) {
  const [link] = await db
    .select({ ownerId: collectionLink.ownerId, kind: collectionLink.kind, ownerName: user.name })
    .from(collectionLink)
    .innerJoin(user, eq(user.id, collectionLink.ownerId))
    .where(eq(collectionLink.token, token));
  if (!link) return null;
  const { ownerId, ownerName } = link;
  if (link.kind === "films") {
    const films = (await getScreens({ ownerId })).map(
      ({ id, title, year, posterPath, status, rating, liked }) => ({
        ...{ id, title, year, posterPath, status, rating, liked },
      }),
    );
    return { kind: link.kind, ownerName, films };
  }
  const books = (await getBooks({ ownerId })).map(
    ({ id, title, author, isbn, coverId, bnfId, status, rating }) => ({
      ...{ id, title, author, isbn, coverId, bnfId, status, rating },
    }),
  );
  return { kind: link.kind, ownerName, books };
}
