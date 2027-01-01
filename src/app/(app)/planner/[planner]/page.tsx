import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { Card, chipClass, PageLoading, Ring } from "@/components/ui";
import { formatDay, monthOf, startOfWeek, todayKey } from "@/lib/dates";
import { EventList } from "@/features/agenda/components/event-list";
import { PetAlerts } from "@/features/animaux/components/pet-lists";
import { getPetAlerts } from "@/features/animaux/queries";
import { PersonCard } from "@/features/aujourdhui/components/person-card";
import { StatusLine } from "@/features/aujourdhui/components/status-line";
import { getDay } from "@/features/aujourdhui/queries";
import { findBudget } from "@/features/budget/access";
import { formatCents } from "@/features/budget/money";
import { getMonth } from "@/features/budget/queries";
import { findCycle } from "@/features/cycle/access";
import { CycleStatus } from "@/features/cycle/components/cycle-status";
import { getPeriods } from "@/features/cycle/queries";
import { getCycle } from "@/features/cycle/rules";
import { WaterCard } from "@/features/eau/components/water-card";
import { getWater } from "@/features/eau/queries";
import { getPlanner, type Planner } from "@/features/planner/access";
import { getSharedWithMe } from "@/features/planner/queries";
import { getSport } from "@/features/sport/queries";
import { TaskList } from "@/features/taches/components/task-list";
import { getTasks } from "@/features/taches/queries";

export const metadata = { title: "Aujourd’hui" };

type Props = PageProps<"/planner/[planner]">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Today {...props} />
    </Suspense>
  );
}

async function Today({ params }: Props) {
  const planner = await getPlanner((await params).planner);
  const [day, tasks, sport, budget, water, animals, periods] = await Promise.all([
    getDay(planner),
    getTasks(planner),
    getSport(planner, 1),
    findBudget(planner, "perso"),
    getWater(planner, todayKey()),
    getPetAlerts(planner, todayKey()),
    findCycle(planner).then((access) => access && getPeriods(planner)),
  ]);
  const month = budget && (await getMonth(budget, monthOf(day.today)));
  const monday = startOfWeek(day.today);
  const workouts = sport.workouts.filter((w) => startOfWeek(w.date) === monday).length;
  const base = `/planner/${planner.slug}`;
  const todo = tasks.filter((t) => !t.done);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-ink-muted text-sm first-letter:uppercase">{formatDay(day.today)}</p>
        <h1 className="mt-1 text-3xl font-semibold break-words sm:text-4xl">
          {planner.isOwner ? `Bonjour ${planner.ownerName}` : `Chez ${planner.ownerName}`}
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:items-start">
        <div className="space-y-5">
          <Tile
            title={planner.isOwner ? "Ma journée" : "Sa journée"}
            href={`${base}/agenda?vue=jour`}
          >
            <div className="space-y-4">
              <StatusLine status={day.status} />
              {day.events.length > 0 && <EventList day={day.today} occurrences={day.events} />}
            </div>
          </Tile>
          <Tile title="Au menu" href={`${base}/menus`}>
            <dl className="grid grid-cols-2 gap-3">
              {(["midi", "soir"] as const).map((slot) => (
                <div key={slot} className="bg-surface-sunken min-w-0 rounded-md px-4 py-3">
                  <dt className="text-ink-muted text-xs capitalize">{slot}</dt>
                  <dd className="text-sm font-semibold break-words">
                    {day[slot]?.title ?? (
                      <span className="text-ink-muted font-normal">Pas prévu</span>
                    )}
                    {day[slot]?.together && (
                      <span className="text-ink-muted block text-xs font-normal">Ensemble</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </Tile>
          {animals.cares.length + animals.supplies.length > 0 && (
            <Tile title="Animaux" href={`${base}/animaux`}>
              <PetAlerts
                slug={planner.slug}
                today={day.today}
                canEdit={planner.canEdit}
                {...animals}
              />
            </Tile>
          )}
        </div>

        <div className="space-y-5">
          <Tile title="À faire" href={`${base}/taches`}>
            <TaskList
              slug={planner.slug}
              tasks={todo.slice(0, 5)}
              today={day.today}
              canEdit={planner.canEdit}
              isOwner={planner.isOwner}
              compact
            />
            {todo.length > 5 && (
              <p className="text-ink-muted mt-2 text-xs">
                et {todo.length - 5} autre{todo.length > 6 ? "s" : ""}
              </p>
            )}
          </Tile>
          {periods && (
            <Tile title="Cycle" href={`${base}/cycle`}>
              <CycleStatus cycle={getCycle(periods, day.today)} today={day.today} />
            </Tile>
          )}
          <Tile title="Eau">
            <WaterCard
              slug={planner.slug}
              ml={water.ml}
              goal={water.goal}
              canEdit={planner.canEdit}
            />
          </Tile>
          <div className="grid grid-cols-2 gap-5">
            <Tile title="Sport" href={`${base}/sport`}>
              <Ring
                value={workouts}
                max={sport.goal}
                className="mx-auto size-24"
                label={`${workouts} séances sur ${sport.goal} cette semaine`}
              >
                <span className="font-display text-2xl leading-none font-semibold">
                  {workouts}/{sport.goal}
                </span>
                <span className="text-ink-muted text-[11px]">semaine</span>
              </Ring>
            </Tile>
            {month && (
              <Tile title="Budget" href={`${base}/budget`}>
                <p className="text-ink-muted text-xs">Reste ce mois</p>
                <p
                  className={`font-display mt-1 text-2xl font-semibold break-words ${month.left < 0 ? "text-danger" : ""}`}
                >
                  {formatCents(month.left)}
                </p>
                <p className="text-ink-muted mt-2 text-xs">{formatCents(month.expense)} dépensés</p>
              </Tile>
            )}
          </div>
        </div>
      </div>

      {planner.isOwner && <Others planner={planner} />}
    </div>
  );
}

function Tile({ title, href, children }: { title: string; href?: string; children: ReactNode }) {
  return (
    <Card className="min-w-0 max-sm:p-4">
      <h2 className="mb-4 text-xl font-semibold">
        {href ? (
          <Link href={href} className="hover:text-accent">
            {title}
          </Link>
        ) : (
          title
        )}
      </h2>
      {children}
    </Card>
  );
}

async function Others({ planner }: { planner: Planner }) {
  const people = await getSharedWithMe();
  return (
    <section className="space-y-4" aria-label={`Proches de ${planner.ownerName}`}>
      <h2 className="text-xl font-semibold">Et de leur côté</h2>
      {people.length === 0 ? (
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-ink-muted max-w-md text-sm">
            Invite un proche et demande-lui de t’inviter en retour : sa journée s’affichera ici.
          </p>
          <Link href="/partage" className={chipClass(true)}>
            Inviter quelqu’un
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:items-start">
          {people.map((p) => (
            <PersonCard key={p.id} id={p.id} />
          ))}
        </div>
      )}
    </section>
  );
}
