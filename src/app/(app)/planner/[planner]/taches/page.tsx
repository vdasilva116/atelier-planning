import { Suspense } from "react";
import { Card, PageLoading } from "@/components/ui";
import { todayKey } from "@/lib/dates";
import { getPlanner } from "@/features/planner/access";
import { getTasks } from "@/features/taches/queries";
import { TaskList } from "@/features/taches/components/task-list";

export const metadata = { title: "Tâches" };

type Props = PageProps<"/planner/[planner]/taches">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Tasks {...props} />
    </Suspense>
  );
}

async function Tasks({ params }: Props) {
  const planner = await getPlanner((await params).planner);
  const tasks = await getTasks(planner);
  return (
    <Card className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold">Tâches</h1>
      <p className="text-ink-muted mt-1 mb-6 text-sm">
        {planner.isOwner
          ? "Le pense-bête : note, coche, oublie."
          : planner.canEdit
            ? `Laisse un pense-bête à ${planner.ownerName}.`
            : `Le pense-bête de ${planner.ownerName}.`}
      </p>
      <TaskList
        slug={planner.slug}
        tasks={tasks}
        today={todayKey()}
        canEdit={planner.canEdit}
        isOwner={planner.isOwner}
      />
    </Card>
  );
}
