import { Suspense } from "react";
import { Card, PageLoading, Ring } from "@/components/ui";
import { PeriodNav } from "@/components/period-nav";
import { todayKey } from "@/lib/dates";
import { GoalList } from "@/features/objectifs/components/goal-list";
import { getGoals } from "@/features/objectifs/queries";
import { isReached, yearInput } from "@/features/objectifs/validation";
import { getPlanner } from "@/features/planner/access";

export const metadata = { title: "Objectifs" };

type Props = PageProps<"/planner/[planner]/objectifs">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Goals {...props} />
    </Suspense>
  );
}

async function Goals({ params, searchParams }: Props) {
  const planner = await getPlanner((await params).planner);
  const asked = yearInput.safeParse(Number((await searchParams).annee));
  const year = asked.success ? asked.data : Number(todayKey().slice(0, 4));
  const goals = await getGoals(planner, year);
  const reached = goals.filter(isReached).length;
  const href = (y: number) => `/planner/${planner.slug}/objectifs?annee=${y}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Objectifs {year}</h1>
        <PeriodNav title={String(year)} previous={href(year - 1)} next={href(year + 1)} />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
        <Card className="flex justify-center">
          <Ring
            value={reached}
            max={goals.length}
            label={`${reached} objectifs atteints sur ${goals.length}`}
            className="size-36"
          >
            <span className="font-display text-3xl leading-none font-semibold">
              {reached}/{goals.length}
            </span>
            <span className="text-ink-muted mt-1 text-xs">atteint{reached > 1 ? "s" : ""}</span>
          </Ring>
        </Card>
        <GoalList
          slug={planner.slug}
          year={year}
          goals={goals}
          canEdit={planner.canEdit}
          isOwner={planner.isOwner}
        />
      </div>
    </div>
  );
}
