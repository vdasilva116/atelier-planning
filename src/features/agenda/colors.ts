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
/** Les agendas des proches prennent ces couleurs, dans l'ordre. */
export const PEOPLE_COLORS: CalendarColor[] = ["prune", "ocre", "sauge", "terre"];
export const colorVar = (color: CalendarColor) => `var(--cal-${color})`;
