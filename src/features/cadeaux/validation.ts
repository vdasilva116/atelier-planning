import { z } from "zod";
import { optionalDateKey, optionalText, requiredText } from "@/lib/validation";
import { parseCents } from "@/features/budget/money";

export const listInput = z.object({
  title: requiredText(80, "Donne un nom à la liste"),
  date: optionalDateKey,
});

/** Adresse web, « https:// » ajouté si besoin. On refuse tout ce qui n'est pas http(s). */
export function cleanUrl(value: string): string | null {
  const text = value.trim();
  const full = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(full);
    const web = url.protocol === "https:" || url.protocol === "http:";
    return web && url.hostname.includes(".") ? url.toString() : null;
  } catch {
    return null;
  }
}

export const giftInput = z.object({
  title: requiredText(200, "Donne un nom au cadeau"),
  priceCents: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : (parseCents(v) ?? -1)))
    .refine((v) => v === null || v > 0, "Prix invalide (ex. 25)"),
  url: z
    .string()
    .trim()
    .max(2000, "Lien trop long")
    .transform((v) => (v === "" ? null : (cleanUrl(v) ?? "invalide")))
    .refine((v) => v !== "invalide", "Lien invalide"),
  note: optionalText(500),
});
