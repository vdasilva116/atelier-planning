"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmButton, Modal } from "@/components/modal";
import { ErrorText } from "@/components/ui";
import { formatKey, relativeDay, startOfWeek } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { deleteWorkout } from "../actions";
import type { Workout } from "../queries";
import { formatMinutes } from "../validation";
import { WorkoutForm } from "./workout-form";

export function WorkoutHistory({
  slug,
  workouts,
  today,
  canEdit,
  isOwner,
}: {
  slug: string;
  workouts: Workout[];
  today: string;
  canEdit: boolean;
  isOwner: boolean;
}) {
  const [editing, setEditing] = useState<Workout | null>(null);
  const deleting = useAction();
  if (workouts.length === 0) {
    return <p className="text-ink-muted text-sm">Aucune séance pour l’instant.</p>;
  }
  const weeks = Map.groupBy(workouts, (w) => startOfWeek(w.date));
  const thisWeek = startOfWeek(today);

  return (
    <div className="space-y-6">
      {[...weeks].map(([monday, list]) => (
        <section key={monday}>
          <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
            <h3 className="font-semibold">
              {monday === thisWeek
                ? "Cette semaine"
                : `Semaine du ${formatKey(monday, { day: "numeric", month: "long" })}`}
            </h3>
            <span className="text-ink-muted text-xs">
              {list.length} séance{list.length > 1 ? "s" : ""} ·{" "}
              {formatMinutes(list.reduce((n, w) => n + w.minutes, 0))}
            </span>
          </div>
          <ul className="space-y-2">
            {list.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setEditing(w)}
                  className="border-line bg-surface-raised enabled:hover:border-accent flex w-full items-center justify-between gap-4 rounded-md border px-4 py-3 text-left transition"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold break-words">
                      {w.isPrivate && (
                        <Icon name="lock" className="mr-1 inline size-3.5 align-[-2px]" />
                      )}
                      {w.activity}
                    </span>
                    <span className="text-ink-muted block text-xs break-words">
                      {relativeDay(w.date, today)}
                      {w.note && ` · ${w.note}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm tabular-nums">{formatMinutes(w.minutes)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {editing && (
        <Modal title="Modifier la séance" onClose={() => setEditing(null)}>
          <WorkoutForm
            slug={slug}
            today={today}
            isOwner={isOwner}
            workout={editing}
            onDone={() => setEditing(null)}
          />
          <div className="mt-4 text-center">
            <ErrorText>{deleting.error}</ErrorText>
            <ConfirmButton
              loading={deleting.pending}
              onConfirm={() =>
                deleting.run(
                  () => deleteWorkout(slug, editing.id),
                  () => setEditing(null),
                )
              }
            >
              Supprimer
            </ConfirmButton>
          </div>
        </Modal>
      )}
    </div>
  );
}
