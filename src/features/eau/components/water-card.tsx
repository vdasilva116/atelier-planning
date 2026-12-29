"use client";

import { useOptimistic, useTransition, useState } from "react";
import { Button, ErrorText } from "@/components/ui";
import type { ActionResult } from "@/lib/use-action";
import { drink, saveWaterGoal } from "../actions";
import { BOTTLE_ML, formatLitres, GLASS_ML, MAX_DAY_ML } from "../validation";

/** Le verre se remplit jusqu'à l'objectif. */
function Glass({ ratio }: { ratio: number }) {
  const height = 80 * Math.min(1, ratio);
  return (
    <svg viewBox="0 0 80 100" className="h-28 w-22 shrink-0" aria-hidden="true">
      <clipPath id="verre">
        <path d="M12 8h56l-6 80a6 6 0 0 1-6 5H24a6 6 0 0 1-6-5Z" />
      </clipPath>
      <g clipPath="url(#verre)">
        <rect width="80" height="100" fill="var(--surface-sunken)" />
        <rect
          width="80"
          height="100"
          fill="var(--cal-canard)"
          opacity="0.75"
          className="transition-transform duration-500"
          style={{ transform: `translateY(${93 - height}px)` }}
        />
      </g>
      <path
        d="M12 8h56l-6 80a6 6 0 0 1-6 5H24a6 6 0 0 1-6-5Z"
        fill="none"
        stroke="var(--ink-muted)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WaterCard({
  slug,
  ml,
  goal,
  canEdit,
}: {
  slug: string;
  ml: number;
  goal: number;
  canEdit: boolean;
}) {
  const [error, setError] = useState<string>();
  const [, start] = useTransition();
  const [state, change] = useOptimistic({ ml, goal }, (s, c: { ml?: number; goal?: number }) => ({
    ml: Math.min(MAX_DAY_ML, Math.max(0, s.ml + (c.ml ?? 0))),
    goal: s.goal + (c.goal ?? 0),
  }));
  const run = (c: { ml?: number; goal?: number }, action: () => Promise<ActionResult>) =>
    start(async () => {
      setError(undefined);
      change(c);
      const result = await action().catch(() => ({
        error: "Impossible d’enregistrer. Vérifie ta connexion.",
      }));
      if (result.error) setError(result.error);
    });
  const add = (step: number) => run({ ml: step }, () => drink(slug, step));
  const moveGoal = (step: number) =>
    run({ goal: step }, () => saveWaterGoal(slug, state.goal + step));
  const small = "h-9! px-3!";

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-5">
        <Glass ratio={state.ml / state.goal} />
        <div className="min-w-0 space-y-3">
          <p role="status">
            <span className="font-display text-3xl font-semibold">{formatLitres(state.ml)}</span>
            <span className="text-ink-muted block text-xs">
              {state.ml >= state.goal
                ? `Objectif de ${formatLitres(state.goal)} atteint`
                : `sur ${formatLitres(state.goal)}`}
            </span>
          </p>
          {canEdit && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" className={small} onClick={() => add(GLASS_ML)}>
                + Verre
              </Button>
              <Button
                type="button"
                variant="secondary"
                className={small}
                onClick={() => add(BOTTLE_ML)}
              >
                + 50 cl
              </Button>
              <Button
                type="button"
                variant="ghost"
                className={small}
                disabled={state.ml === 0}
                aria-label="Retirer un verre"
                onClick={() => add(-GLASS_ML)}
              >
                − Verre
              </Button>
            </div>
          )}
        </div>
      </div>
      {canEdit && (
        <details className="text-sm">
          <summary className="text-ink-muted w-fit cursor-pointer text-xs">
            Changer l’objectif
          </summary>
          <div className="mt-2 flex items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              className="size-9! px-0!"
              aria-label="Baisser l’objectif"
              disabled={state.goal <= 500}
              onClick={() => moveGoal(-250)}
            >
              −
            </Button>
            <span className="w-20 text-center">{formatLitres(state.goal)}</span>
            <Button
              type="button"
              variant="secondary"
              className="size-9! px-0!"
              aria-label="Augmenter l’objectif"
              disabled={state.goal >= 5000}
              onClick={() => moveGoal(250)}
            >
              +
            </Button>
          </div>
        </details>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
