import { addDays, diffDays, formatKey } from "@/lib/dates";

/** Calculs du cycle, sans base de données. Ce sont des estimations. */
export const FLOWS = { light: "Léger", medium: "Moyen", heavy: "Abondant" } as const;
export type Flow = keyof typeof FLOWS;

export const SYMPTOMS = {
  cramps: "Crampes",
  back: "Mal de dos",
  headache: "Maux de tête",
  fatigue: "Fatigue",
  bloating: "Ballonnements",
  breasts: "Seins sensibles",
  skin: "Boutons",
  mood: "Humeur changeante",
  cravings: "Fringales",
  sleep: "Mauvais sommeil",
} as const;
export type Symptom = keyof typeof SYMPTOMS;

export const DEFAULT_CYCLE = 28;
export const DEFAULT_PERIOD = 5;
export const MAX_PERIOD = 15;
/** Deux débuts de règles plus proches que ça : sûrement une erreur de saisie. */
export const MIN_CYCLE = 15;
/** Au-delà, un mois a sûrement été oublié : on ne le compte pas dans la moyenne. */
const MAX_CYCLE = 60;
/** Sans fin notée, on considère les règles terminées après ce nombre de jours. */
const OPEN_DAYS = 10;
const RECENT = 6;
const PREDICTIONS = 6;

export type PeriodDates = { startDate: string; endDate: string | null };
export type DayKind = "period" | "predicted" | "fertile";

const average = (list: number[], fallback: number) =>
  list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : fallback;

/** Dernier jour à afficher pour des règles, même si la fin n'est pas notée. */
function lastDay(p: PeriodDates, today: string) {
  if (p.endDate) return p.endDate;
  const limit = addDays(p.startDate, OPEN_DAYS - 1);
  return limit < today ? limit : today;
}

/** Jours entre des règles et les suivantes, null si l'écart n'est pas crédible. */
export function cycleLength(start: string, next: string | undefined) {
  const days = next ? diffDays(start, next) : 0;
  return days >= MIN_CYCLE && days <= MAX_CYCLE ? days : null;
}

export function getCycle(periods: PeriodDates[], today: string) {
  const list = [...periods].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const lengths = list
    .map((p, i) => cycleLength(p.startDate, list[i + 1]?.startDate))
    .filter((n) => n !== null)
    .slice(-RECENT);
  const durations = list
    .flatMap((p) => (p.endDate ? [diffDays(p.startDate, p.endDate) + 1] : []))
    .slice(-RECENT);
  const cycleDays = average(lengths, DEFAULT_CYCLE);
  const periodDays = average(durations, DEFAULT_PERIOD);
  const stats = { cycleDays, periodDays, lengths };

  const last = list.at(-1);
  if (!last) return { ...stats, current: null, predictions: [] };

  const next = addDays(last.startDate, cycleDays);
  const late = Math.max(0, diffDays(next, today));
  // Trop de retard : il manque sûrement des règles dans le suivi.
  const stale = diffDays(last.startDate, today) > MAX_CYCLE;
  // En retard, les prochaines règles sont attendues à partir d'aujourd'hui.
  const expected = late ? today : next;
  const predictions = stale
    ? []
    : Array.from({ length: PREDICTIONS }, (_, i) => {
        const start = addDays(expected, i * cycleDays);
        // L'ovulation a lieu environ 14 jours avant les règles suivantes.
        const ovulation = addDays(i === 0 ? next : start, -14);
        return {
          start,
          end: addDays(start, periodDays - 1),
          fertileFrom: addDays(ovulation, -5),
          fertileTo: addDays(ovulation, 1),
        };
      });
  return {
    ...stats,
    current: {
      startDate: last.startDate,
      day: diffDays(last.startDate, today) + 1,
      ongoing: last.startDate <= today && lastDay(last, today) >= today,
      late,
      stale,
    },
    predictions,
  };
}
export type Cycle = ReturnType<typeof getCycle>;

/** Ce que représente un jour dans le calendrier. Ce qui est noté passe avant les estimations. */
export function dayKind(
  day: string,
  periods: PeriodDates[],
  { predictions }: Pick<Cycle, "predictions">,
  today: string,
): DayKind | null {
  if (periods.some((p) => p.startDate <= day && day <= lastDay(p, today))) return "period";
  if (predictions.some((p) => p.start <= day && day <= p.end)) return "predicted";
  if (predictions.some((p) => p.fertileFrom <= day && day <= p.fertileTo)) return "fertile";
  return null;
}

export const plural = (n: number) => `${n} jour${n > 1 ? "s" : ""}`;
const short = (key: string) => formatKey(key, { weekday: "short", day: "numeric", month: "short" });

/** « Prochaines règles dans 12 jours », et le détail en dessous. */
export function cycleText({ current, predictions }: Cycle, today: string) {
  if (!current) return { title: "Rien de noté", detail: null };
  const [next] = predictions;
  if (current.stale || !next) {
    return {
      title: `Dernières règles il y a ${plural(current.day - 1)}`,
      detail: "Note les dernières pour relancer les estimations.",
    };
  }
  if (current.ongoing) {
    return {
      title: `Règles, jour ${current.day}`,
      detail: `Prochaines vers le ${short(next.start)}`,
    };
  }
  if (current.late) return { title: `Retard de ${plural(current.late)}`, detail: null };
  const days = diffDays(today, next.start);
  if (days === 0) return { title: "Règles prévues aujourd’hui", detail: null };
  return { title: `Règles dans ${plural(days)}`, detail: `Vers le ${short(next.start)}` };
}

/** Message si ces dates ne collent pas avec les règles déjà notées. */
export function periodConflict(next: PeriodDates, others: PeriodDates[]): string | null {
  const clash = others.some((p) => {
    const [a, b] = p.startDate < next.startDate ? [p, next] : [next, p];
    return (
      diffDays(a.startDate, b.startDate) < MIN_CYCLE || (a.endDate && a.endDate >= b.startDate)
    );
  });
  return clash ? "Des règles sont déjà notées autour de ces dates. Modifie-les plutôt." : null;
}
