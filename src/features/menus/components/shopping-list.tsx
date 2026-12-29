"use client";

import { type FormEvent, useOptimistic, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { Button, cx, ErrorText, Input } from "@/components/ui";
import { type ActionResult, useAction } from "@/lib/use-action";
import { addShoppingItem, clearBoughtItems, shopForWeek, toggleShoppingItem } from "../actions";
import type { ShoppingItem } from "../queries";

export function ShoppingList({
  slug,
  items,
  weekDay,
  canEdit,
}: {
  slug: string;
  items: ShoppingItem[];
  /** Un jour de la semaine affichée, pour remplir la liste depuis ses menus. */
  weekDay: string;
  canEdit: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const adding = useAction();
  const filling = useAction();
  const clearing = useAction();
  const [toggleError, setToggleError] = useState<string>();
  const [, start] = useTransition();
  const [list, setDone] = useOptimistic(items, (state, change: { id: string; done: boolean }) =>
    state.map((i) => (i.id === change.id ? { ...i, done: change.done } : i)),
  );

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (adding.pending) return;
    const label = String(new FormData(e.currentTarget).get("label"));
    adding.run(
      () => addShoppingItem(slug, label),
      () => form.current?.reset(),
    );
  }
  const toggle = (id: string, done: boolean) =>
    start(async () => {
      setToggleError(undefined);
      setDone({ id, done });
      const result: ActionResult = await toggleShoppingItem(slug, id, done).catch(() => ({
        error: "Impossible d’enregistrer. Vérifie ta connexion.",
      }));
      if (result.error) setToggleError(result.error);
    });

  return (
    <div className="space-y-4">
      {canEdit && (
        <>
          <form ref={form} onSubmit={submit} className="flex gap-2">
            <Input
              name="label"
              required
              maxLength={80}
              placeholder="Lait, œufs…"
              aria-label="Article à acheter"
              enterKeyHint="done"
            />
            <Button type="submit" loading={adding.pending} aria-label="Ajouter" className="px-4">
              {!adding.pending && <Icon name="plus" className="size-4" />}
            </Button>
          </form>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            loading={filling.pending}
            onClick={() => filling.run(() => shopForWeek(slug, weekDay))}
          >
            Remplir depuis les menus
          </Button>
        </>
      )}
      <ErrorText>{adding.error ?? filling.error ?? clearing.error ?? toggleError}</ErrorText>
      {list.length ? (
        <ul className="divide-line divide-y">
          {list.map((i) => (
            <li key={i.id}>
              <label className="flex cursor-pointer items-center gap-3 py-2.5 text-sm">
                <input
                  type="checkbox"
                  className="accent-accent size-5 shrink-0"
                  checked={i.done}
                  disabled={!canEdit}
                  onChange={(e) => toggle(i.id, e.target.checked)}
                />
                <span
                  className={cx("min-w-0 break-words", i.done && "text-ink-muted line-through")}
                >
                  {i.label}
                </span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-muted text-sm">La liste est vide.</p>
      )}
      {canEdit && list.some((i) => i.done) && (
        <Button
          type="button"
          variant="ghost"
          loading={clearing.pending}
          onClick={() => clearing.run(() => clearBoughtItems(slug))}
        >
          Retirer ce qui est coché
        </Button>
      )}
    </div>
  );
}
