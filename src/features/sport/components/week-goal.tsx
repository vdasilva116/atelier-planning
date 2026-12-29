"use client";

import { Button, ErrorText, Ring } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { saveGoal } from "../actions";

export function WeekGoal({
  slug,
  count,
  goal,
  canEdit,
}: {
  slug: string;
  count: number;
  goal: number;
  canEdit: boolean;
}) {
  const { pending, error, run } = useAction();
  const change = (n: number) => run(() => saveGoal(slug, n));
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Ring
        value={count}
        max={goal}
        label={`${count} séances sur ${goal} cette semaine`}
        className="size-36"
      >
        <span className="font-display text-4xl leading-none font-semibold">{count}</span>
        <span className="text-ink-muted text-xs">sur {goal}</span>
      </Ring>
      <p className="text-sm font-semibold">
        {count >= goal
          ? "Objectif atteint 🎉"
          : `Encore ${goal - count} séance${goal - count > 1 ? "s" : ""} cette semaine`}
      </p>
      {canEdit && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            className="size-10! px-0! text-lg"
            aria-label="Baisser l’objectif"
            disabled={pending || goal <= 1}
            onClick={() => change(goal - 1)}
          >
            −
          </Button>
          <span className="text-ink-muted w-32 text-sm">{goal} par semaine</span>
          <Button
            type="button"
            variant="secondary"
            className="size-10! px-0! text-lg"
            aria-label="Augmenter l’objectif"
            disabled={pending || goal >= 14}
            onClick={() => change(goal + 1)}
          >
            +
          </Button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
