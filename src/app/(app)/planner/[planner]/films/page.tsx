import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { todayKey } from "@/lib/dates";
import { ScreensView } from "@/features/films/components/screens-view";
import { getScreens } from "@/features/films/queries";
import { getCollectionPath } from "@/features/collections/queries";
import { getPlanner } from "@/features/planner/access";

export const metadata = { title: "Films et séries" };

type Props = PageProps<"/planner/[planner]/films">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Screens {...props} />
    </Suspense>
  );
}

async function Screens({ params }: Props) {
  const planner = await getPlanner((await params).planner);
  return (
    <ScreensView
      slug={planner.slug}
      screens={await getScreens(planner)}
      today={todayKey()}
      canEdit={planner.canEdit}
      isOwner={planner.isOwner}
      sharePath={await getCollectionPath(planner, "films")}
    />
  );
}
