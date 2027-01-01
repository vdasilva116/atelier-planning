import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { todayKey } from "@/lib/dates";
import { Library } from "@/features/livres/components/library";
import { getBooks } from "@/features/livres/queries";
import { getCollectionPath } from "@/features/collections/queries";
import { getPlanner } from "@/features/planner/access";

export const metadata = { title: "Bibliothèque" };

type Props = PageProps<"/planner/[planner]/livres">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Books {...props} />
    </Suspense>
  );
}

async function Books({ params }: Props) {
  const planner = await getPlanner((await params).planner);
  return (
    <Library
      slug={planner.slug}
      books={await getBooks(planner)}
      today={todayKey()}
      canEdit={planner.canEdit}
      isOwner={planner.isOwner}
      sharePath={await getCollectionPath(planner, "livres")}
    />
  );
}
