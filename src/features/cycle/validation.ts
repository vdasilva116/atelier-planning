import { z } from "zod";
import { diffDays } from "@/lib/dates";
import { dateKey, optionalDateKey, optionalText } from "@/lib/validation";
import { type Flow, FLOWS, MAX_PERIOD, type Symptom, SYMPTOMS } from "./rules";

export const periodInput = z
  .object({ startDate: dateKey, endDate: optionalDateKey })
  .refine((p) => !p.endDate || p.endDate >= p.startDate, "La fin doit être après le début")
  .refine(
    (p) => !p.endDate || diffDays(p.startDate, p.endDate) < MAX_PERIOD,
    `${MAX_PERIOD} jours maximum : vérifie les dates`,
  );

export const dayInput = z.object({
  date: dateKey,
  flow: z.preprocess((v) => v || null, z.enum(Object.keys(FLOWS) as [Flow, ...Flow[]]).nullable()),
  symptoms: z
    .array(z.enum(Object.keys(SYMPTOMS) as [Symptom, ...Symptom[]]))
    .max(20)
    .transform((list) => [...new Set(list)]),
  note: optionalText(500),
});
