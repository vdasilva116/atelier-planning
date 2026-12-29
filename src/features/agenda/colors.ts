/** Couleurs d'agenda, définies dans globals.css (--cal-…), assorties à la charte. */
export const CALENDAR_COLORS = {
  canard: "Bleu canard",
  sauge: "Sauge",
  terre: "Terre cuite",
  ocre: "Ocre",
  prune: "Prune",
  ardoise: "Ardoise",
} as const;

export type CalendarColor = keyof typeof CALENDAR_COLORS;
export const colorKeys = Object.keys(CALENDAR_COLORS) as [CalendarColor, ...CalendarColor[]];
export const colorVar = (color: CalendarColor) => `var(--cal-${color})`;
