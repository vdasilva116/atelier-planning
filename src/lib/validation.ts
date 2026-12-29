import { z } from "zod";
import { isDateKey, isMonthKey } from "./dates";

/** Briques de validation communes à toutes les rubriques. */
export const requiredText = (max: number, message = "Ce champ est obligatoire") =>
  z.string().trim().min(1, message).max(max, `${max} caractères maximum`);

/** Texte facultatif : espaces retirés, vide → null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max} caractères maximum`)
    .nullish()
    .transform((v) => v || null);

export const dateKey = z
  .string()
  .refine((v) => isDateKey(v) && v >= "1970-01-01" && v <= "2200-01-01", "Date invalide");
export const optionalDateKey = z.preprocess((v) => v || null, dateKey.nullable());
export const monthKey = z.string().refine(isMonthKey, "Mois invalide");
export const id = z.uuid("Élément introuvable");
export const optionalId = z.preprocess((v) => v || null, id.nullable());
