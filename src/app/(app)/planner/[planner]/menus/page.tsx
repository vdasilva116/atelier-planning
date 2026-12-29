import { Suspense } from "react";
import { PeriodNav } from "@/components/period-nav";
import { Card, PageLoading } from "@/components/ui";
import { addDays, formatKey, isDateKey, todayKey, weekKeys } from "@/lib/dates";
import { getPlanner } from "@/features/planner/access";
import { getDishes, getMeals, getShoppingList } from "@/features/menus/queries";
import { DishList } from "@/features/menus/components/dish-list";
import { ShoppingList } from "@/features/menus/components/shopping-list";
import { WeekMenu } from "@/features/menus/components/week-menu";

export const metadata = { title: "Menus" };

type Props = PageProps<"/planner/[planner]/menus">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Menus {...props} />
    </Suspense>
  );
}

const short = (key: string) => formatKey(key, { day: "numeric", month: "short" });

async function Menus({ params, searchParams }: Props) {
  const planner = await getPlanner((await params).planner);
  const { semaine } = await searchParams;
  const today = todayKey();
  const days = weekKeys(typeof semaine === "string" && isDateKey(semaine) ? semaine : today);
  const [meals, dishes, items] = await Promise.all([
    getMeals(planner, days[0], days[6]),
    getDishes(planner),
    getShoppingList(planner),
  ]);
  const { slug, canEdit } = planner;
  const href = (day: string) => `/planner/${slug}/menus?semaine=${day}`;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="space-y-8">
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-semibold">Menus</h1>
            <PeriodNav
              title={`${short(days[0])} – ${short(days[6])}`}
              previous={href(addDays(days[0], -7))}
              next={href(addDays(days[0], 7))}
            />
          </div>
          <WeekMenu
            slug={slug}
            days={days}
            today={today}
            meals={meals}
            dishes={dishes}
            canEdit={canEdit}
          />
        </section>
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Plats favoris</h2>
          <DishList slug={slug} dishes={dishes} canEdit={canEdit} />
        </section>
      </div>
      <Card>
        <h2 className="mb-4 text-xl font-semibold">Liste de courses</h2>
        <ShoppingList slug={slug} items={items} weekDay={days[0]} canEdit={canEdit} />
      </Card>
    </div>
  );
}
