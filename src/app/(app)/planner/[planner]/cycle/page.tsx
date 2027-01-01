import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { isMonthKey, monthGrid, monthOf, todayKey } from "@/lib/dates";
import { findCycle } from "@/features/cycle/access";
import { CycleView } from "@/features/cycle/components/cycle-view";
import { getCycleDays, getPeriods } from "@/features/cycle/queries";
import { getPlanner } from "@/features/planner/access";

export const metadata = { title: "Cycle" };

type Props = PageProps<"/planner/[planner]/cycle">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Cycle {...props} />
    </Suspense>
  );
}

async function Cycle({ params, searchParams }: Props) {
  const planner = await getPlanner((await params).planner);
  const access = await findCycle(planner);
  if (!access) notFound();
  const { mois } = await searchParams;
  const today = todayKey();
  const asked = typeof mois === "string" && isMonthKey(mois) ? mois : "";
  const month = asked > "1971" && asked < "2199" ? asked : monthOf(today);
  const grid = monthGrid(month);
  const [periods, days] = await Promise.all([
    getPeriods(planner),
    getCycleDays(planner, grid[0], grid[grid.length - 1]),
  ]);
  return (
    <CycleView
      slug={planner.slug}
      month={month}
      today={today}
      periods={periods}
      days={days}
      isOwner={planner.isOwner}
      shared={access.shared}
    />
  );
}
