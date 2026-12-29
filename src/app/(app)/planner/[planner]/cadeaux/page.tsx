import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { GiftLists } from "@/features/cadeaux/components/gift-lists";
import { getGiftLists } from "@/features/cadeaux/queries";
import { getPlanner } from "@/features/planner/access";

export const metadata = { title: "Cadeaux" };

type Props = PageProps<"/planner/[planner]/cadeaux">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Gifts {...props} />
    </Suspense>
  );
}

async function Gifts({ params }: Props) {
  const planner = await getPlanner((await params).planner);
  return (
    <GiftLists
      slug={planner.slug}
      lists={await getGiftLists(planner)}
      canEdit={planner.canEdit}
      isOwner={planner.isOwner}
    />
  );
}
