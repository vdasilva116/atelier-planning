import { z } from "zod";
import { dateKey, id, requiredText } from "@/lib/validation";

/** « perso », ou l'identifiant d'un menu commun. */
export const menuRef = z.union([z.literal("perso"), id]);

export const mealInput = z.object({
  date: dateKey,
  slot: z.enum(["midi", "soir"]),
  /** Vide = on retire le repas. */
  title: z.string().trim().max(120, "120 caractères maximum"),
});

/** Ingrédients : un par ligne (ou séparés par des virgules), sans doublon. */
export function parseIngredients(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(/[\n;]|,(?!\d)/)
    .map((s) =>
      s
        .trim()
        .replace(/^[-•*]\s*/, "")
        .slice(0, 80),
    )
    .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
    .slice(0, 60);
}

export const dishInput = z.object({
  name: requiredText(120, "Donne un nom au plat"),
  ingredients: z.string().max(4000).transform(parseIngredients),
});

/** Ingrédients des plats prévus qui ne sont pas déjà dans la liste de courses. */
export function missingIngredients(
  meals: { title: string }[],
  dishes: { name: string; ingredients: string[] }[],
  list: string[],
): string[] {
  const planned = new Set(meals.map((m) => m.title.toLowerCase()));
  const known = new Set(list.map((l) => l.toLowerCase()));
  return dishes
    .filter((d) => planned.has(d.name.toLowerCase()))
    .flatMap((d) => d.ingredients)
    .filter((i) => !known.has(i.toLowerCase()) && known.add(i.toLowerCase()));
}
