"use server";

import { and, eq } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import type { ActionResult } from "@/lib/use-action";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { id } from "@/lib/validation";
import { editPlanner } from "@/features/planner/access";
import { book } from "./schema";
import { isbnUrl, rankBooks, readRecords, searchUrls } from "./bnf";
import { parseIsbn } from "./isbn";
import { findOpenLibrary } from "./open-library";
import { bookInput, type BookResult } from "./validation";

export async function saveBook(slug: string, bookId: string | null, input: unknown) {
  const schema = z.object({ bookId: id.nullable(), data: bookInput });
  return editPlanner(slug, schema, { bookId, data: input }, async ({ ownerId }, parsed) => {
    if (parsed.bookId) {
      await db
        .update(book)
        .set(parsed.data)
        .where(and(eq(book.id, parsed.bookId), eq(book.ownerId, ownerId)));
      return;
    }
    const { isbn, coverId } = parsed.data;
    const [row] = await db
      .insert(book)
      .values({ ownerId, ...parsed.data })
      .returning({ id: book.id });
    if (!isbn || coverId) return;
    // La couverture se cherche après la réponse, pour ne pas faire attendre.
    after(async () => {
      const found = await findOpenLibrary(isbn).catch(() => null);
      if (found?.coverId) {
        await db.update(book).set({ coverId: found.coverId }).where(eq(book.id, row.id));
      }
    });
  });
}

export async function deleteBook(slug: string, bookId: string) {
  return editPlanner(slug, id, bookId, async ({ ownerId }, valid) => {
    await db.delete(book).where(and(eq(book.id, valid), eq(book.ownerId, ownerId)));
  });
}

type Search = ActionResult & { books?: BookResult[] };

async function getText(url: URL, ms: number) {
  const response = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!response.ok) throw new Error(`Réponse ${response.status}`);
  return response.text();
}

/** Livre d'après son code-barres : la BnF d'abord, puis Open Library (livres étrangers). */
async function findByIsbn(isbn: string): Promise<Search> {
  const [bnf, other] = await Promise.allSettled([
    getText(isbnUrl(isbn), 12_000).then(readRecords),
    findOpenLibrary(isbn),
  ]);
  const extra = other.status === "fulfilled" ? other.value : null;
  const found = (bnf.status === "fulfilled" && bnf.value[0]) || extra;
  if (found) return { books: [{ ...found, isbn, coverId: extra?.coverId ?? null }] };
  if (bnf.status === "rejected") {
    return { error: "La BnF ne répond pas. Réessaie, ou remplis le livre à la main." };
  }
  return { books: [] };
}

/** Cherche en français à la BnF, par titre, auteur ou ISBN. Seul le texte cherché est envoyé. */
export async function searchBooks(input: string): Promise<Search> {
  await requireUser();
  const text = String(input).trim().slice(0, 200);
  const isbn = parseIsbn(text);
  if (isbn) return findByIsbn(isbn);
  if (!/[\p{L}\p{N}].*[\p{L}\p{N}]/u.test(text)) return { error: "Écris au moins deux lettres" };

  const answers = await Promise.allSettled(
    searchUrls(text).map((url) => getText(url, 20_000).then(readRecords)),
  );
  const books = answers.flatMap((a) => (a.status === "fulfilled" ? a.value : []));
  if (books.length === 0 && answers.some((a) => a.status === "rejected")) {
    return { error: "La BnF ne répond pas. Réessaie, ou remplis le livre à la main." };
  }
  return { books: rankBooks(books, text) };
}
