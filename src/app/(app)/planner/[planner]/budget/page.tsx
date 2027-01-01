import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PeriodNav } from "@/components/period-nav";
import { Card, chipClass, PageLoading, Ring } from "@/components/ui";
import { addMonths, formatMonth, isMonthKey, monthOf, todayKey } from "@/lib/dates";
import { getPlanner } from "@/features/planner/access";
import { findBudget, getJointAccounts } from "@/features/budget/access";
import { formatCents } from "@/features/budget/money";
import { getContacts, getCoOwners, getMonth } from "@/features/budget/queries";
import { BudgetLines } from "@/features/budget/components/budget-lines";
import { CategoryList } from "@/features/budget/components/category-list";
import { LeaveAccount, NewJointAccount } from "@/features/budget/components/joint-account";

export const metadata = { title: "Budget" };

type Props = PageProps<"/planner/[planner]/budget">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Budget {...props} />
    </Suspense>
  );
}

async function Budget({ params, searchParams }: Props) {
  const planner = await getPlanner((await params).planner);
  const query = await searchParams;
  const today = todayKey();
  const month =
    typeof query.mois === "string" && isMonthKey(query.mois) ? query.mois : monthOf(today);
  const ref = typeof query.compte === "string" ? query.compte : "perso";
  const budget = await findBudget(planner, ref);
  if (!budget) notFound();

  const [data, joints, contacts, coOwners] = await Promise.all([
    getMonth(budget, month),
    getJointAccounts(planner),
    planner.isOwner ? getContacts() : [],
    budget.joint ? getCoOwners(budget.id, planner.viewerId) : [],
  ]);
  const href = (account: string, m: string) =>
    `/planner/${planner.slug}/budget?compte=${account}&mois=${m}`;
  const { income, expense, left } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Budget</h1>
        <PeriodNav
          title={formatMonth(month)}
          previous={href(ref, addMonths(month, -1))}
          next={href(ref, addMonths(month, 1))}
        />
      </div>

      {(planner.isOwner || joints.length > 0) && (
        <nav aria-label="Comptes" className="flex flex-wrap items-center gap-2">
          {[{ id: "perso", name: "Perso" }, ...joints].map((a) => (
            <Link
              key={a.id}
              href={href(a.id, month)}
              aria-current={a.id === ref ? "true" : undefined}
              className={chipClass(a.id === ref)}
            >
              {a.name}
            </Link>
          ))}
          {planner.isOwner && <NewJointAccount contacts={contacts} first={joints.length === 0} />}
        </nav>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        <div className="contents lg:block lg:space-y-6">
          <Card className="flex items-center gap-5">
            <Ring
              value={expense}
              max={income || expense}
              danger={left < 0}
              className="size-28"
              label={`${formatCents(expense)} dépensés sur ${formatCents(income)}`}
            >
              <span className="font-display text-2xl font-semibold">
                {income > 0 ? `${Math.round((expense / income) * 100)} %` : "–"}
              </span>
              <span className="text-ink-muted text-[11px]">dépensé</span>
            </Ring>
            <dl className="min-w-0 space-y-2 text-sm">
              <div>
                <dt className="text-ink-muted text-xs">Reste ce mois</dt>
                <dd
                  className={`font-display text-2xl leading-tight font-semibold ${left < 0 ? "text-danger" : ""}`}
                >
                  {formatCents(left)}
                </dd>
              </div>
              <div className="text-ink-muted text-xs">
                <dt className="inline">{budget.joint ? "Versements" : "Revenus"} </dt>
                <dd className="text-ink inline tabular-nums">{formatCents(income)}</dd>
              </div>
              <div className="text-ink-muted text-xs">
                <dt className="inline">Dépenses </dt>
                <dd className="text-ink inline tabular-nums">{formatCents(expense)}</dd>
              </div>
            </dl>
          </Card>
          <Card className="max-lg:order-1">
            <h2 className="mb-3 text-xl font-semibold">Catégories</h2>
            <CategoryList
              slug={planner.slug}
              account={ref}
              rows={data.categories.map((c) => ({
                ...c,
                spent: data.byCategory.get(c.id) ?? 0,
              }))}
              uncategorized={data.byCategory.get(null) ?? 0}
              canEdit={budget.canEdit}
            />
          </Card>
          {budget.joint && (
            <div className="text-ink-muted text-sm max-lg:order-1">
              <p>
                {coOwners.length
                  ? `Partagé avec ${coOwners.map((c) => c.name).join(", ")}.`
                  : "Personne d’autre sur ce compte."}
              </p>
              <LeaveAccount accountId={budget.id} alone={coOwners.length === 0} />
            </div>
          )}
        </div>
        <BudgetLines
          slug={planner.slug}
          account={ref}
          month={month}
          today={today}
          joint={budget.joint}
          canEdit={budget.canEdit}
          canBePrivate={budget.seesPrivate}
          categories={data.categories}
          lines={data.lines}
          skipped={data.skipped}
        />
      </div>
    </div>
  );
}
