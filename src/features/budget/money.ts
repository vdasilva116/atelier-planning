import { dayInMonth } from "@/lib/dates";
import type { EntryKind } from "./schema";

const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const roundEuros = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

/** « 1 250,50 € », ou « 1 250 € » quand il n'y a pas de centimes. */
export const formatCents = (cents: number) =>
  (cents % 100 === 0 ? roundEuros : euros).format(cents / 100);

/** « 12,50 », « 1 200 » ou « 12.5 € » → centimes. Renvoie null si ce n'est pas un montant. */
export function parseCents(value: string): number | null {
  const clean = value.replace(/[\s€]/g, "").replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export type Line = {
  id: string;
  kind: EntryKind;
  label: string;
  amountCents: number;
  categoryId: string | null;
  isPrivate: boolean;
  date: string;
  /** Vrai pour une charge ou un revenu fixe. */
  fixed: boolean;
  authorName: string | null;
};

type Fixed = Omit<Line, "date" | "fixed" | "authorName"> & {
  dayOfMonth: number;
  startMonth: string;
  endMonth: string | null;
};

/** Lignes fixes d'un mois donné. */
export function fixedLines(rows: Fixed[], month: string): Line[] {
  return rows
    .filter((r) => r.startMonth <= month && (!r.endMonth || month <= r.endMonth))
    .map((r) => ({
      id: r.id,
      kind: r.kind,
      label: r.label,
      amountCents: r.amountCents,
      categoryId: r.categoryId,
      isPrivate: r.isPrivate,
      date: dayInMonth(month, r.dayOfMonth),
      fixed: true,
      authorName: null,
    }));
}

export function summarize(lines: Line[]) {
  let income = 0;
  let expense = 0;
  const byCategory = new Map<string | null, number>();
  for (const l of lines) {
    if (l.kind === "income") {
      income += l.amountCents;
      continue;
    }
    expense += l.amountCents;
    byCategory.set(l.categoryId, (byCategory.get(l.categoryId) ?? 0) + l.amountCents);
  }
  return { income, expense, left: income - expense, byCategory };
}
