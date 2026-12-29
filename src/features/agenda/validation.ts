import { z } from "zod";
import { dateKey, optionalDateKey, optionalId, optionalText, requiredText } from "@/lib/validation";
import { colorKeys } from "./colors";

export const RECURRENCES = {
  none: "Ne se répète pas",
  daily: "Tous les jours",
  weekly: "Toutes les semaines",
  biweekly: "Une semaine sur deux",
  monthly: "Tous les mois",
  yearly: "Tous les ans",
} as const;

const time = z.preprocess(
  (v) => v || null,
  z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Heure invalide")
    .nullable(),
);

export const eventInput = z
  .object({
    title: requiredText(200, "Donne un titre à l’événement"),
    calendarId: optionalId,
    allDay: z.boolean(),
    startDate: dateKey,
    startTime: time,
    endDate: dateKey,
    endTime: time,
    recurrence: z.enum(["none", "daily", "weekly", "biweekly", "monthly", "yearly"]),
    until: optionalDateKey,
    location: optionalText(200),
    notes: optionalText(2000),
    isPrivate: z.boolean(),
  })
  .transform(({ allDay, ...e }) => ({
    ...e,
    startTime: allDay ? null : e.startTime,
    endTime: allDay ? null : e.endTime,
    until: e.recurrence === "none" ? null : e.until,
    allDay,
  }))
  .refine((e) => e.allDay || (e.startTime && e.endTime), "Indique une heure de début et de fin")
  .refine(
    (e) => `${e.startDate}${e.startTime ?? ""}` <= `${e.endDate}${e.endTime ?? ""}`,
    "La fin doit être après le début",
  )
  .refine((e) => !e.until || e.until >= e.startDate, "La répétition finit avant de commencer")
  .transform((e) => {
    const { allDay: _allDay, ...data } = e;
    void _allDay;
    return data;
  });

export const calendarInput = z.object({
  name: requiredText(60, "Donne un nom à l’agenda"),
  color: z.enum(colorKeys),
  isPrivate: z.boolean(),
});
