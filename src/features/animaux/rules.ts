import { addDays, addMonths, dayInMonth, diffDays, monthOf } from "@/lib/dates";

/** Calculs des réserves et des soins, sans base de données. */
export const REPEATS = {
  d1: "Tous les jours",
  d3: "Tous les 3 jours",
  d7: "Toutes les semaines",
  d14: "Toutes les 2 semaines",
  m1: "Tous les mois",
  m3: "Tous les 3 mois",
  m6: "Tous les 6 mois",
  m12: "Tous les ans",
} as const;
export type Repeat = keyof typeof REPEATS;

/** On prévient ce nombre de jours avant la fin d'un paquet ou la date d'un soin. */
export const LOW_DAYS = 5;
export const SOON_DAYS = 3;

/** Prochaine date d'un soin fait aujourd'hui (null s'il ne se répète pas). */
export function nextCare(repeat: Repeat | null, today: string): string | null {
  if (!repeat) return null;
  const n = Number(repeat.slice(1));
  if (repeat[0] === "d") return addDays(today, n);
  return dayInMonth(addMonths(monthOf(today), n), Number(today.slice(8)));
}

type Stock = { startedOn: string; lastsDays: number | null };

/** Jours restants (0 ou moins : c'est fini), ou null si la durée n'est pas connue. */
export function daysLeft({ startedOn, lastsDays }: Stock, today: string) {
  return lastsDays === null ? null : diffDays(today, addDays(startedOn, lastsDays));
}

/** Un paquet racheté en avance commence quand le précédent se termine. */
export function restart(stock: Stock, today: string) {
  const left = daysLeft(stock, today);
  return left !== null && left > 0 ? addDays(today, left) : today;
}

/** « 3 ans », « 5 mois », ou null si la date est inconnue ou à venir. */
export function petAge(birthDate: string | null, today: string) {
  if (!birthDate || birthDate > today) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const months = (ty - y) * 12 + tm - m - (td < d ? 1 : 0);
  if (months < 1) return "moins d’un mois";
  if (months < 12) return `${months} mois`;
  const years = Math.floor(months / 12);
  return `${years} an${years > 1 ? "s" : ""}`;
}

/** Ce qu'on écrit dans la liste de courses (80 caractères maximum). */
export const shoppingLabel = (s: { name: string; detail: string | null }) =>
  [s.name, s.detail].filter(Boolean).join(" ").slice(0, 80).trim();

export const VERDICTS = { love: "Adore", ok: "Mange bien", no: "N’aime pas" } as const;
export type Verdict = keyof typeof VERDICTS;
