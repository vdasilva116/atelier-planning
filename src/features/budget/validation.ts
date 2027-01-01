import { z } from "zod";
import { dateKey, id, monthKey, optionalId, requiredText } from "@/lib/validation";
import { parseCents } from "./money";

export const DEFAULT_CATEGORIES = [
  "Logement",
  "Courses",
  "Transport",
  "Sorties",
  "Abonnements",
  "Santé",
  "Autre",
];

const amount = z
  .string()
  .transform(parseCents)
  .refine((v): v is number => v !== null && v > 0, "Montant invalide (ex. 12,50)");

/** « perso », ou l'identifiant d'un compte joint. */
export const accountRef = z.union([z.literal("perso"), id]);

const line = z.object({
  kind: z.enum(["expense", "income"]),
  label: requiredText(120, "Donne un nom à cette ligne"),
  amountCents: amount,
  categoryId: optionalId,
  isPrivate: z.boolean(),
});

export const entryInput = line.extend({ date: dateKey });
export const recurringInput = line.extend({
  dayOfMonth: z.coerce.number().int().min(1, "Jour invalide").max(31, "Jour invalide"),
  startMonth: monthKey,
});

/** Ligne fixe changée pour un mois, ou à partir d'un mois. */
export const fixedInput = recurringInput.pick({
  label: true,
  amountCents: true,
  categoryId: true,
  dayOfMonth: true,
});

export const categoryInput = z.object({
  name: requiredText(40, "Donne un nom à la catégorie"),
  limitCents: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : (parseCents(v) ?? -1)))
    .refine((v) => v === null || v > 0, "Plafond invalide (ex. 250)"),
});
