import { Suspense } from "react";
import { PageLoading } from "@/components/ui";
import { isDateKey, toKey, toTime } from "@/lib/dates";
import { getPlanner } from "@/features/planner/access";
import { getCalendars, getOccurrences } from "@/features/agenda/queries";
import { toMode, visibleRange } from "@/features/agenda/range";
import { AgendaView } from "@/features/agenda/components/agenda-view";

export const metadata = { title: "Agenda" };

type Props = PageProps<"/planner/[planner]/agenda">;

export default function Page(props: Props) {
  return (
    <Suspense fallback={<PageLoading />}>
      <Agenda {...props} />
    </Suspense>
  );
}

async function Agenda({ params, searchParams }: Props) {
  const planner = await getPlanner((await params).planner);
  const query = await searchParams;
  const now = new Date();
  const today = toKey(now);
  const mode = toMode(query.vue);
  const asked = typeof query.date === "string" ? query.date : "";
  const date = isDateKey(asked) && asked > "1971" && asked < "2199" ? asked : today;
  const [from, to] = visibleRange(mode, date);
  const [occurrences, calendars] = await Promise.all([
    getOccurrences(planner, from, to),
    getCalendars(planner),
  ]);
  return (
    <AgendaView
      slug={planner.slug}
      mode={mode}
      date={date}
      today={today}
      now={toTime(now)}
      occurrences={occurrences}
      calendars={calendars}
      canEdit={planner.canEdit}
      isOwner={planner.isOwner}
    />
  );
}
