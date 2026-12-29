import { addDays, monthGrid, monthOf, startOfWeek } from "@/lib/dates";

export type AgendaMode = "jour" | "semaine" | "mois";

export const toMode = (v: unknown): AgendaMode => (v === "jour" || v === "mois" ? v : "semaine");

/** Premier et dernier jour affichés. */
export function visibleRange(mode: AgendaMode, date: string): [string, string] {
  if (mode === "jour") return [date, date];
  if (mode === "semaine") return [startOfWeek(date), addDays(startOfWeek(date), 6)];
  const grid = monthGrid(monthOf(date));
  return [grid[0], grid[grid.length - 1]];
}
