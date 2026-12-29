import { z } from "zod";
import { dateKey, optionalText, requiredText } from "@/lib/validation";

export const ACTIVITIES = ["Marche", "Course", "Muscu", "Vélo", "Natation", "Yoga", "Rando", "Ski"];
export const DURATIONS = [15, 30, 45, 60, 90];
export const DEFAULT_GOAL = 3;

export const workoutInput = z.object({
  activity: requiredText(40, "Choisis une activité"),
  minutes: z.coerce
    .number("Indique une durée")
    .int("Indique une durée en minutes")
    .min(1, "Indique une durée")
    .max(1440, "Durée trop longue"),
  date: dateKey,
  note: optionalText(500),
  isPrivate: z.boolean(),
});

export const goalInput = z.number().int().min(1).max(14);

/** « 45 min », « 1 h 30 ». */
export function formatMinutes(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}
