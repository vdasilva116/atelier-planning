import "server-only";
import { z } from "zod";
import type { BookResult } from "./validation";

const response = z.object({
  docs: z.array(
    z.object({
      title: z.string(),
      author_name: z.array(z.string()).optional(),
      cover_i: z.number().optional(),
    }),
  ),
});

/** Couverture, et secours pour les livres absents de la BnF. */
export async function findOpenLibrary(isbn: string): Promise<BookResult | null> {
  const url = new URL("https://openlibrary.org/search.json");
  url.search = new URLSearchParams({
    q: `isbn:${isbn}`,
    limit: "1",
    fields: "title,author_name,cover_i",
  }).toString();
  const answer = await fetch(url, { signal: AbortSignal.timeout(6_000) });
  if (!answer.ok) return null;
  const [doc] = response.parse(await answer.json()).docs;
  if (!doc) return null;
  return {
    title: doc.title.slice(0, 300),
    author: doc.author_name?.[0]?.slice(0, 200) ?? null,
    isbn,
    coverId: doc.cover_i && doc.cover_i > 0 ? doc.cover_i : null,
    bnfId: null,
  };
}
