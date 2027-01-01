import { z } from "zod";
import { dateKey, optionalDateKey, optionalId, optionalText, requiredText } from "@/lib/validation";
import { type Repeat, REPEATS, type Verdict, VERDICTS } from "./rules";

export const SPECIES = {
  cat: "Chat",
  dog: "Chien",
  rabbit: "Lapin",
  rodent: "Rongeur",
  bird: "Oiseau",
  fish: "Poisson",
  reptile: "Reptile",
  horse: "Cheval",
  other: "Autre",
} as const;
export type Species = keyof typeof SPECIES;

export const petInput = z.object({
  name: requiredText(60, "Donne son nom"),
  species: z.enum(Object.keys(SPECIES) as [Species, ...Species[]]),
  birthDate: optionalDateKey,
  note: optionalText(1000),
});

export const supplyInput = z.object({
  petId: optionalId,
  name: requiredText(60, "Écris le produit"),
  detail: optionalText(100),
  lastsDays: z.preprocess(
    (v) => (v === "" || v == null ? null : Number(v)),
    z
      .number("Nombre de jours invalide")
      .int("Mets un nombre de jours entier")
      .min(1, "Mets au moins 1 jour")
      .max(730, "730 jours maximum")
      .nullable(),
  ),
  startedOn: dateKey,
});

export const tasteInput = z.object({
  petId: optionalId,
  name: requiredText(80, "Écris la pâtée ou l’aliment"),
  verdict: z.enum(Object.keys(VERDICTS) as [Verdict, ...Verdict[]]),
  note: optionalText(300),
});

export const careInput = z.object({
  petId: optionalId,
  title: requiredText(100, "Écris le soin"),
  repeat: z.preprocess(
    (v) => v || null,
    z.enum(Object.keys(REPEATS) as [Repeat, ...Repeat[]]).nullable(),
  ),
  nextOn: dateKey,
});
