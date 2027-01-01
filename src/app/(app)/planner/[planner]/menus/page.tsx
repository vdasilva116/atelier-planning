import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PeriodNav } from "@/components/period-nav";
import { Card, chipClass, PageLoading } from "@/components/ui";
import { addDays, formatKey, isDateKey, todayKey, weekKeys } from "@/lib/dates";
import { getPlanner } from "@/features/planner/access";
import { getContacts } from "@/features/budget/queries";
import { findMenu, getMenuMembers, getSharedMenus } from "@/features/menus/access";
import { getDishes, getMeals, getShoppingList } from "@/features/menus/queries";
import { DishList } from "@/features/menus/components/dish-list";
import { LeaveMenu, NewSharedMenu } from "@/features/menus/components/shared-menu";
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
  const { semaine, menu: asked } = await searchParams;
  const ref = typeof asked === "string" ? asked : "perso";
  const menu = await findMenu(planner, ref);
  if (!menu) notFound();
  const { menuId } = menu.place;
  const today = todayKey();
  const days = weekKeys(typeof semaine === "string" && isDateKey(semaine) ? semaine : today);
  const members = menuId ? await getMenuMembers(menuId) : [];
  const [meals, dishes, items, shared, contacts] = await Promise.all([
    getMeals(menu.place, days[0], days[6]),
    getDishes(menuId ? members.map((m) => m.id) : [planner.ownerId]),
    getShoppingList(menu.place),
    getSharedMenus(planner),
    planner.isOwner ? getContacts() : [],
  ]);
  const { slug } = planner;
  const { canEdit } = menu;
  const others = members.filter((m) => m.id !== planner.viewerId);
  const href = (day: string, to = ref) => `/planner/${slug}/menus?menu=${to}&semaine=${day}`;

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
          {(planner.isOwner || shared.length > 0) && (
            <nav aria-label="Menus" className="flex flex-wrap items-center gap-2">
              {[{ id: "perso", name: planner.isOwner ? "Mes menus" : "Ses menus" }, ...shared].map(
                (m) => (
                  <Link
                    key={m.id}
                    href={href(days[0], m.id)}
                    aria-current={m.id === ref ? "true" : undefined}
                    className={chipClass(m.id === ref)}
                  >
                    {m.name}
                  </Link>
                ),
              )}
              {planner.isOwner && <NewSharedMenu contacts={contacts} first={shared.length === 0} />}
            </nav>
          )}
          <WeekMenu
            key={ref}
            slug={slug}
            menu={ref}
            days={days}
            today={today}
            meals={meals}
            dishes={dishes}
            canEdit={canEdit}
          />
        </section>
        {menuId ? (
          <div className="text-ink-muted text-sm">
            <p>
              {others.length
                ? `Partagé avec ${others.map((m) => m.name).join(", ")}. Les plats favoris de chacun sont proposés ici.`
                : "Personne d’autre sur ce menu."}
            </p>
            <LeaveMenu menuId={menuId} alone={others.length === 0} />
          </div>
        ) : (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">Plats favoris</h2>
            <DishList slug={slug} dishes={dishes} canEdit={canEdit} />
          </section>
        )}
      </div>
      <Card>
        <h2 className="mb-4 text-xl font-semibold">Liste de courses</h2>
        <ShoppingList
          key={ref}
          menu={ref}
          slug={slug}
          items={items}
          weekDay={days[0]}
          canEdit={canEdit}
        />
      </Card>
    </div>
  );
}
