"use client";

import { type FormEvent, useOptimistic, useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, CheckRow, cx, ErrorText, Field, Input } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { checkYearGoal, deleteYearGoal, moveYearGoal, saveYearGoal } from "../actions";
import type { Goal } from "../queries";
import { isReached } from "../validation";

const number = new Intl.NumberFormat("fr-FR");

export function GoalList({
  slug,
  year,
  goals,
  canEdit,
  isOwner,
}: {
  slug: string;
  year: number;
  goals: Goal[];
  canEdit: boolean;
  isOwner: boolean;
}) {
  const [open, setOpen] = useState<Goal | "new" | null>(null);
  return (
    <div className="space-y-4">
      {goals.length === 0 && (
        <p className="text-ink-muted text-sm">Aucun objectif noté pour {year}.</p>
      )}
      <ul className="space-y-3">
        {goals.map((g) => (
          <GoalRow key={g.id} slug={slug} goal={g} canEdit={canEdit} onEdit={() => setOpen(g)} />
        ))}
      </ul>
      {canEdit && (
        <Button type="button" onClick={() => setOpen("new")}>
          <Icon name="plus" className="size-4" /> Objectif
        </Button>
      )}
      {open && (
        <GoalForm
          slug={slug}
          year={year}
          goal={open === "new" ? undefined : open}
          isOwner={isOwner}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function GoalRow({
  slug,
  goal,
  canEdit,
  onEdit,
}: {
  slug: string;
  goal: Goal;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const { pending, error, run } = useAction();
  // L'affichage change tout de suite, sans attendre le serveur.
  const [g, preview] = useOptimistic(goal, (state, change: Partial<Goal>) => ({
    ...state,
    ...change,
  }));
  const reached = isReached(g);
  const step = (n: number) =>
    run(() => {
      preview({ current: Math.max(0, g.current + n) });
      return moveYearGoal(slug, g.id, n);
    });

  return (
    <li className="border-line bg-surface-raised rounded-md border px-4 py-3">
      <div className="flex items-center gap-3">
        {g.target === null && (
          <input
            type="checkbox"
            aria-label={g.title}
            checked={g.done}
            disabled={!canEdit || pending}
            onChange={(e) => {
              const done = e.target.checked;
              run(() => {
                preview({ done });
                return checkYearGoal(slug, g.id, done);
              });
            }}
            className="accent-accent size-5 shrink-0"
          />
        )}
        <button
          type="button"
          disabled={!canEdit}
          onClick={onEdit}
          className="min-w-0 flex-1 text-left enabled:cursor-pointer"
        >
          <span className="block text-sm font-semibold break-words">
            {g.isPrivate && <Icon name="lock" className="mr-1 inline size-3.5 align-[-2px]" />}
            {g.title}
          </span>
          {g.target !== null && (
            <span className="text-ink-muted block text-xs tabular-nums">
              {number.format(g.current)} sur {number.format(g.target)} {g.unit}
            </span>
          )}
        </button>
        {reached && <span className="text-accent shrink-0 text-sm font-semibold">Atteint ✓</span>}
        {g.target !== null && canEdit && (
          <div className="flex shrink-0 gap-1">
            <Button
              type="button"
              variant="secondary"
              className="size-10! px-0! text-lg"
              aria-label={`Retirer 1 à ${g.title}`}
              disabled={pending || g.current <= 0}
              onClick={() => step(-1)}
            >
              −
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="size-10! px-0! text-lg"
              aria-label={`Ajouter 1 à ${g.title}`}
              disabled={pending}
              onClick={() => step(1)}
            >
              +
            </Button>
          </div>
        )}
      </div>
      {g.target !== null && (
        <span className="bg-surface-sunken mt-3 block h-2 overflow-hidden rounded-full">
          <span
            className={cx("bg-accent block h-full rounded-full transition-[width] duration-500")}
            style={{ width: `${Math.min(100, (g.current / g.target) * 100)}%` }}
          />
        </span>
      )}
      <ErrorText>{error}</ErrorText>
    </li>
  );
}

function GoalForm({
  slug,
  year,
  goal,
  isOwner,
  onClose,
}: {
  slug: string;
  year: number;
  goal?: Goal;
  isOwner: boolean;
  onClose: () => void;
}) {
  const [measured, setMeasured] = useState(goal ? goal.target !== null : false);
  const saving = useAction();
  const deleting = useAction();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    saving.run(async () => {
      const result = await saveYearGoal(slug, goal?.id ?? null, {
        year,
        title: form.get("title"),
        target: measured ? form.get("target") : null,
        unit: form.get("unit"),
        isPrivate: form.get("isPrivate") === "on",
      });
      // Pour un gros nombre (euros, kilomètres), on saisit directement où on en est.
      const move = goal && measured ? Number(form.get("current") ?? 0) - goal.current : 0;
      return result.error || !move ? result : moveYearGoal(slug, goal!.id, move);
    }, onClose);
  }
  return (
    <Modal title={goal ? "Modifier l’objectif" : `Objectif ${year}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Objectif">
          <Input
            name="title"
            required
            maxLength={200}
            defaultValue={goal?.title}
            placeholder="Lire plus, passer le permis…"
            autoFocus={!goal}
          />
        </Field>
        <CheckRow
          label="Avec un nombre à atteindre"
          hint="Par exemple 12 livres ou 500 km."
          checked={measured}
          onChange={(e) => setMeasured(e.target.checked)}
        />
        {measured && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Nombre">
              <Input
                name="target"
                type="number"
                inputMode="numeric"
                min={1}
                max={1000000}
                required
                defaultValue={goal?.target ?? ""}
              />
            </Field>
            <Field label="Unité">
              <Input
                name="unit"
                maxLength={30}
                defaultValue={goal?.unit ?? ""}
                placeholder="livres"
              />
            </Field>
            {goal && (
              <Field label="Où j’en suis">
                <Input
                  name="current"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={1000000}
                  required
                  defaultValue={goal.current}
                />
              </Field>
            )}
          </div>
        )}
        {isOwner && (
          <CheckRow
            name="isPrivate"
            label="Privé"
            hint="Les autres ne le verront pas du tout."
            defaultChecked={goal?.isPrivate}
          />
        )}
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        {goal && (
          <div className="text-center">
            <ConfirmButton
              loading={deleting.pending}
              onConfirm={() => deleting.run(() => deleteYearGoal(slug, goal.id), onClose)}
            >
              Supprimer
            </ConfirmButton>
          </div>
        )}
      </form>
    </Modal>
  );
}
