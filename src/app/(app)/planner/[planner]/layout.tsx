import { Suspense } from "react";
import { getPlanner } from "@/features/planner/access";
import { getSharedWithMe } from "@/features/planner/queries";
import { KeepFresh } from "@/features/planner/components/keep-fresh";
import { PlannerNav } from "@/features/planner/components/planner-nav";

export default function Layout({ children, params }: LayoutProps<"/planner/[planner]">) {
  return (
    // Espace en bas sur téléphone : la barre des rubriques est fixe.
    <div className="pb-20 lg:pb-0">
      <Suspense fallback={<div className="mb-6 h-12 lg:mb-8" />}>
        <Nav params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function Nav({ params }: { params: Promise<{ planner: string }> }) {
  const planner = await getPlanner((await params).planner);
  const people = (await getSharedWithMe()).map((p) => ({ slug: p.id, name: p.name }));
  return (
    <>
      <PlannerNav
        current={{ slug: planner.slug, name: planner.ownerName }}
        people={people}
        canEdit={planner.canEdit}
      />
      <KeepFresh slug={planner.slug} />
    </>
  );
}
