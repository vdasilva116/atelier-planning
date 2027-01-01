import "server-only";
import { toKey, toTime } from "@/lib/dates";
import type { Planner } from "@/features/planner/access";
import { onDay, statusAt } from "@/features/agenda/occurrences";
import { getOccurrences } from "@/features/agenda/queries";
import { getSharedMenus, personal } from "@/features/menus/access";
import { getMeals } from "@/features/menus/queries";

/** L'essentiel de la journée de quelqu'un, avec les mêmes règles de confidentialité qu'ailleurs. */
export async function getDay(planner: Planner) {
  const now = new Date();
  const today = toKey(now);
  const time = toTime(now);
  const [occurrences, own, shared] = await Promise.all([
    getOccurrences(planner, today, today),
    getMeals(personal(planner), today, today),
    getSharedMenus(planner).then((menus) =>
      Promise.all(menus.map((m) => getMeals({ ownerId: null, menuId: m.id }, today, today))),
    ),
  ]);
  // Un repas prévu ensemble passe avant celui du menu perso.
  const meal = (slot: "midi" | "soir") => {
    const together = shared.flat().find((m) => m.slot === slot);
    const title = (together ?? own.find((m) => m.slot === slot))?.title;
    return title ? { title, together: Boolean(together) } : undefined;
  };
  const events = onDay(occurrences, today);
  return {
    today,
    events,
    /** Ce qui n'est pas encore terminé. */
    ahead: events.filter((o) => !o.endTime || o.endDate > today || o.endTime > time),
    status: statusAt(events, today, time),
    midi: meal("midi"),
    soir: meal("soir"),
  };
}
