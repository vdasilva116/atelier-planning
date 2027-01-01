import Link from "next/link";
import { Icon } from "@/components/icons";
import { Card } from "@/components/ui";
import { getPlanner } from "@/features/planner/access";
import { EventList } from "@/features/agenda/components/event-list";
import { getDay } from "../queries";
import { StatusLine } from "./status-line";

const SHOWN = 3;

/** La journée d'une personne qui partage son planner avec moi. */
export async function PersonCard({ id }: { id: string }) {
  const planner = await getPlanner(id);
  const day = await getDay(planner);
  const more = day.ahead.length - SHOWN;
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display min-w-0 text-xl font-semibold break-words">
          <Link href={`/planner/${id}`} className="hover:text-accent">
            {planner.ownerName}
          </Link>
        </h3>
        <Link
          href={`/planner/${id}`}
          className="text-accent flex shrink-0 items-center text-sm font-semibold"
          aria-label={`Voir le planner de ${planner.ownerName}`}
        >
          Voir <Icon name="right" className="size-4" />
        </Link>
      </div>
      <StatusLine status={day.status} />
      {day.ahead.length > 0 && (
        <EventList day={day.today} occurrences={day.ahead.slice(0, SHOWN)} />
      )}
      {more > 0 && (
        <p className="text-ink-muted text-xs">
          et {more} autre{more > 1 ? "s" : ""} aujourd’hui
        </p>
      )}
      {(day.midi || day.soir) && (
        <p className="text-ink-muted flex items-center gap-2 text-sm">
          <Icon name="meals" className="size-4" />
          {[
            day.midi && `Midi : ${day.midi.title}${day.midi.together ? " (ensemble)" : ""}`,
            day.soir && `Soir : ${day.soir.title}${day.soir.together ? " (ensemble)" : ""}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </Card>
  );
}
