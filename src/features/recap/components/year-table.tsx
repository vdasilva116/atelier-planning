import Link from "next/link";
import { cx } from "@/components/ui";
import { formatKey } from "@/lib/dates";
import { formatCents } from "@/features/budget/money";
import { formatLitres } from "@/features/eau/validation";
import { formatMinutes } from "@/features/sport/validation";
import type { MonthRecap } from "../queries";

/** Toute l'année en un tableau. Les mois à venir restent vides. */
export function YearTable({
  months,
  selected,
  current,
  href,
}: {
  months: MonthRecap[];
  selected: string;
  current: string;
  href: (month: string) => string;
}) {
  const cell = "px-3 py-3 text-right whitespace-nowrap tabular-nums";
  return (
    <div className="border-line bg-surface-raised overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-ink-muted border-line border-b text-xs">
            <th className="px-4 py-3 text-left font-normal">Mois</th>
            {["Sport", "Eau par jour", "Tâches", "Livres", "Films", "Dépenses", "Reste"].map(
              (h) => (
                <th key={h} className="px-3 py-3 text-right font-normal whitespace-nowrap">
                  {h}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody className="divide-line divide-y">
          {months.map((m) => {
            const future = m.month > current;
            const values = [
              m.sessions && `${m.sessions} · ${formatMinutes(m.minutes)}`,
              m.waterPerDay !== null && formatLitres(m.waterPerDay),
              m.tasks,
              m.books.length,
              m.screens.length,
              m.expense && formatCents(m.expense),
              (m.income || m.expense) && formatCents(m.income - m.expense),
            ];
            return (
              <tr key={m.month} className={cx(m.month === selected && "bg-accent-soft")}>
                <th scope="row" className="px-4 py-3 text-left font-semibold capitalize">
                  {future ? (
                    <span className="text-ink-muted font-normal">
                      {formatKey(`${m.month}-01`, { month: "long" })}
                    </span>
                  ) : (
                    <Link href={href(m.month)} className="hover:text-accent">
                      {formatKey(`${m.month}-01`, { month: "long" })}
                    </Link>
                  )}
                </th>
                {values.map((v, i) => (
                  <td key={i} className={cell}>
                    {(!future && v) || <span className="text-ink-muted">–</span>}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
