import { Suspense } from "react";
import { Card, PageLoading } from "@/components/ui";
import { startOfWeek, todayKey } from "@/lib/dates";
import { getPlanner } from "@/features/planner/access";
import { getSport } from "@/features/sport/queries";
import { WeekGoal } from "@/features/sport/components/week-goal";
import { WorkoutForm } from "@/features/sport/components/workout-form";
import { WorkoutHistory } from "@/features/sport/components/workout-history";

export const metadata = { title: "Sport" };

type Props = PageProps<"/planner/[planner]/sport">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Sport {...props} />
    </Suspense>
  );
}

async function Sport({ params }: Props) {
  const planner = await getPlanner((await params).planner);
  const { canEdit, isOwner, slug } = planner;
  const { workouts, goal } = await getSport(planner);
  const today = todayKey();
  const monday = startOfWeek(today);
  const count = workouts.filter((w) => startOfWeek(w.date) === monday).length;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Sport</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
        <Card>
          <WeekGoal slug={slug} count={count} goal={goal} canEdit={canEdit} />
        </Card>
        {canEdit && (
          <Card>
            <h2 className="mb-4 text-xl font-semibold">Noter une séance</h2>
            <WorkoutForm slug={slug} today={today} isOwner={isOwner} />
          </Card>
        )}
      </div>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Historique</h2>
        <WorkoutHistory
          slug={slug}
          workouts={workouts}
          today={today}
          canEdit={canEdit}
          isOwner={isOwner}
        />
      </section>
    </div>
  );
}
