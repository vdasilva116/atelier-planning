import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { todayKey } from "@/lib/dates";
import { PetsView } from "@/features/animaux/components/pets-view";
import { getPets } from "@/features/animaux/queries";
import { getPlanner } from "@/features/planner/access";

export const metadata = { title: "Animaux" };

type Props = PageProps<"/planner/[planner]/animaux">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Animals {...props} />
    </Suspense>
  );
}

async function Animals({ params }: Props) {
  const planner = await getPlanner((await params).planner);
  const today = todayKey();
  return (
    <PetsView
      slug={planner.slug}
      today={today}
      canEdit={planner.canEdit}
      {...await getPets(planner, today)}
    />
  );
}
