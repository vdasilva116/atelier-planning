import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import type { Planner } from "@/features/planner/access";
import { book } from "./schema";

export function getBooks(planner: Planner) {
  return db
    .select({
      id: book.id,
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      coverId: book.coverId,
      bnfId: book.bnfId,
      status: book.status,
      rating: book.rating,
      finishedOn: book.finishedOn,
      note: book.note,
    })
    .from(book)
    .where(eq(book.ownerId, planner.ownerId))
    .orderBy(sql`${book.finishedOn} desc nulls last`, desc(book.createdAt));
}
export type Book = Awaited<ReturnType<typeof getBooks>>[number];
