import { type ReactNode, Suspense } from "react";
import { Card, PageLoading } from "@/components/ui";
import { PeriodNav } from "@/components/period-nav";
import { addMonths, formatKey, formatMonth, isMonthKey, monthOf, todayKey } from "@/lib/dates";
import { formatCents } from "@/features/budget/money";
import { formatLitres } from "@/features/eau/validation";
import { getPlanner } from "@/features/planner/access";
import { YearTable } from "@/features/recap/components/year-table";
import { getMonths } from "@/features/recap/queries";
import { formatMinutes } from "@/features/sport/validation";

export const metadata = { title: "Récap" };

type Props = PageProps<"/planner/[planner]/recap">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Recap {...props} />
    </Suspense>
  );
}

async function Recap({ params, searchParams }: Props) {
  const planner = await getPlanner((await params).planner);
  const asked = (await searchParams).mois;
  const current = monthOf(todayKey());
  const month =
    typeof asked === "string" && isMonthKey(asked) && asked <= current && asked > "2000"
      ? asked
      : current;
  const year = month.slice(0, 4);
  // Décembre de l’année d’avant en plus, pour comparer janvier.
  const all = await getMonths(
    planner,
    Array.from({ length: 13 }, (_, i) => addMonths(`${year}-01`, i - 1)),
  );
  const index = all.findIndex((m) => m.month === month);
  const [before, m] = [all[index - 1], all[index]];
  const href = (key: string) => `/planner/${planner.slug}/recap?mois=${key}`;
  const than = formatKey(`${before.month}-01`, { month: "long" });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Récap</h1>
        <PeriodNav
          title={formatMonth(month)}
          previous={href(addMonths(month, -1))}
          next={month < current ? href(addMonths(month, 1)) : null}
        />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat
          label="Sport"
          value={`${m.sessions} séance${m.sessions > 1 ? "s" : ""}`}
          detail={m.minutes ? formatMinutes(m.minutes) : undefined}
          previous={`${than} : ${before.sessions}`}
        />
        <Stat
          label="Eau par jour"
          value={m.waterPerDay === null ? "–" : formatLitres(m.waterPerDay)}
          detail={
            m.waterDays
              ? `en moyenne, sur ${m.waterDays} jour${m.waterDays > 1 ? "s" : ""} noté${m.waterDays > 1 ? "s" : ""}`
              : "rien de noté"
          }
          previous={
            before.waterPerDay === null
              ? undefined
              : `${than} : ${formatLitres(before.waterPerDay)}`
          }
        />
        <Stat
          label="Tâches terminées"
          value={String(m.tasks)}
          previous={`${than} : ${before.tasks}`}
        />
        <Stat
          label="Dépenses"
          value={formatCents(m.expense)}
          detail={m.income ? `pour ${formatCents(m.income)} de revenus` : undefined}
          previous={`${than} : ${formatCents(before.expense)}`}
        />
        <Stat
          label="Reste du mois"
          value={formatCents(m.income - m.expense)}
          previous={`${than} : ${formatCents(before.income - before.expense)}`}
        />
        <Stat
          label="Livres terminés"
          value={String(m.books.length)}
          detail={m.books.join(", ") || undefined}
          previous={`${than} : ${before.books.length}`}
        />
        <Stat
          label="Films et séries vus"
          value={String(m.screens.length)}
          detail={m.screens.join(", ") || undefined}
          previous={`${than} : ${before.screens.length}`}
        />
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">L’année {year}</h2>
        <YearTable months={all.slice(1)} selected={month} current={current} href={href} />
        <p className="text-ink-muted text-xs">
          Budget personnel uniquement, sans les comptes joints.
        </p>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  detail,
  previous,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
  previous?: string;
}) {
  return (
    <Card className="min-w-0 p-4! sm:p-5!">
      <p className="text-ink-muted text-xs">{label}</p>
      <p className="font-display mt-1 text-2xl leading-tight font-semibold break-words">{value}</p>
      {detail && <p className="mt-1 text-xs break-words">{detail}</p>}
      {previous && <p className="text-ink-muted mt-2 text-xs">{previous}</p>}
    </Card>
  );
}
