import { z } from "zod";
import { optionalText, requiredText } from "@/lib/validation";

export const yearInput = z.number().int().min(2020).max(2100);

export const goalInput = z
  .object({
    year: yearInput,
    title: requiredText(200, "Écris ton objectif"),
    target: z.preprocess(
      (v) => (v === "" || v == null ? null : Number(v)),
      z
        .number("Nombre invalide")
        .int("Mets un nombre entier")
        .min(1, "Mets un nombre d’au moins 1")
        .max(1_000_000, "Nombre trop grand")
        .nullable(),
    ),
    unit: optionalText(30),
    isPrivate: z.boolean(),
  })
  .transform((g) => ({ ...g, unit: g.target === null ? null : g.unit }));

export const isReached = (g: { target: number | null; current: number; done: boolean }) =>
  g.target === null ? g.done : g.current >= g.target;
