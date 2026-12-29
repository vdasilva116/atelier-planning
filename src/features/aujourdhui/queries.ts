import "server-only";
import { toKey, toTime } from "@/lib/dates";
import type { Planner } from "@/features/planner/access";
import { onDay, statusAt } from "@/features/agenda/occurrences";
import { getOccurrences } from "@/features/agenda/queries";
import { getMeals } from "@/features/menus/queries";

/** L'essentiel de la journée de quelqu'un, avec les mêmes règles de confidentialité qu'ailleurs. */
export async function getDay(planner: Planner) {
  const now = new Date();
  const today = toKey(now);
  const time = toTime(now);
  const [occurrences, meals] = await Promise.all([
    getOccurrences(planner, today, today),
    getMeals(planner, today, today),
  ]);
  const events = onDay(occurrences, today);
  return {
    today,
    events,
    /** Ce qui n'est pas encore terminé. */
    ahead: events.filter((o) => !o.endTime || o.endDate > today || o.endTime > time),
    status: statusAt(events, today, time),
    midi: meals.find((m) => m.slot === "midi")?.title,
    soir: meals.find((m) => m.slot === "soir")?.title,
  };
}
