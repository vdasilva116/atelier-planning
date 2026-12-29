import { z } from "zod";
import { optionalDateKey, optionalText, requiredText } from "@/lib/validation";
import { isIsbn13 } from "./isbn";

/** Dans l'ordre d'affichage. */
export const STATUSES = {
  reading: "En cours",
  to_read: "À lire",
  wish: "Souhaités",
  read: "Lus",
} as const;

export const bookInput = z
  .object({
    title: requiredText(300, "Donne le titre du livre"),
    author: optionalText(200),
    isbn: z.string().refine(isIsbn13, "ISBN invalide").nullable(),
    coverId: z.number().int().positive().max(2_000_000_000).nullable(),
    bnfId: z
      .string()
      .regex(/^cb\d{8}[\da-z]$/)
      .nullable(),
    status: z.enum(["reading", "to_read", "wish", "read"]),
    rating: z.number().int().min(1).max(5).nullable(),
    finishedOn: optionalDateKey,
    note: optionalText(2000),
  })
  // La note et la date de fin n'ont de sens que pour un livre lu.
  .transform((b) => (b.status === "read" ? b : { ...b, rating: null, finishedOn: null }));

export type BookResult = {
  title: string;
  author: string | null;
  isbn: string | null;
  coverId: number | null;
  bnfId: string | null;
};
