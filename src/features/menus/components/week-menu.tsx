"use client";

import { type FormEvent, useId, useState } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { Button, Chip, cx, ErrorText, Field, Input } from "@/components/ui";
import { formatDay, formatKey } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { saveMeal } from "../actions";
import type { Dish, Meal } from "../queries";
import type { MealSlot } from "../schema";

const slots: { value: MealSlot; label: string }[] = [
  { value: "midi", label: "Midi" },
  { value: "soir", label: "Soir" },
];

export function WeekMenu({
  slug,
  menu,
  days,
  today,
  meals,
  dishes,
  canEdit,
}: {
  slug: string;
  menu: string;
  days: string[];
  today: string;
  meals: Meal[];
  dishes: Dish[];
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState<{ date: string; slot: MealSlot } | null>(null);
  const find = (date: string, slot: MealSlot) =>
    meals.find((m) => m.date === date && m.slot === slot)?.title ?? "";

  return (
    <>
      <ol className="border-line bg-surface-raised divide-line divide-y rounded-lg border">
        {days.map((d) => (
          <li
            key={d}
            className={cx(
              "grid grid-cols-[3rem_1fr_1fr] items-stretch gap-2 p-2 first:rounded-t-lg last:rounded-b-lg sm:grid-cols-[6rem_1fr_1fr]",
              d === today && "bg-accent-soft",
            )}
          >
            <div className="flex flex-col justify-center pl-2">
              <span className="text-ink-muted text-xs">
                <span className="sm:hidden">{formatKey(d, { weekday: "short" })}</span>
                <span className="hidden sm:inline">{formatKey(d, { weekday: "long" })}</span>
              </span>
              <span className="font-display text-xl leading-tight font-semibold">
                {Number(d.slice(8))}
              </span>
            </div>
            {slots.map((s) => {
              const title = find(d, s.value);
              return (
                <button
                  key={s.value}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setEditing({ date: d, slot: s.value })}
                  aria-label={`${s.label}, ${formatDay(d)} : ${title || "rien de prévu"}`}
                  className={cx(
                    "min-h-14 min-w-0 rounded-md border px-3 py-2 text-left text-sm transition",
                    title
                      ? "border-line bg-surface-raised"
                      : "border-line text-ink-muted border-dashed",
                    canEdit && "hover:border-accent",
                  )}
                >
                  <span className="text-ink-muted block text-xs">{s.label}</span>
                  <span className={cx("break-words", title && "font-semibold")}>
                    {title || (canEdit ? "+" : "–")}
                  </span>
                </button>
              );
            })}
          </li>
        ))}
      </ol>
      {editing && (
        <EditMeal
          slug={slug}
          menu={menu}
          {...editing}
          title={find(editing.date, editing.slot)}
          dishes={dishes}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function EditMeal({
  slug,
  menu,
  date,
  slot,
  title,
  dishes,
  onClose,
}: {
  slug: string;
  menu: string;
  date: string;
  slot: MealSlot;
  title: string;
  dishes: Dish[];
  onClose: () => void;
}) {
  const [value, setValue] = useState(title);
  const listId = useId();
  const { pending, error, run } = useAction();
  const save = (next: string) =>
    run(() => saveMeal(slug, menu, { date, slot, title: next }), onClose);

  function submit(e: FormEvent) {
    e.preventDefault();
    save(value);
  }
  return (
    <Modal title={`${slot === "midi" ? "Midi" : "Soir"}, ${formatDay(date)}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Plat">
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={120}
            autoFocus
            list={listId}
            placeholder="Carbonara, restes, resto…"
          />
          <datalist id={listId}>
            {dishes.map((d) => (
              <option key={d.id} value={d.name} />
            ))}
          </datalist>
        </Field>
        {dishes.length > 0 && (
          <div>
            <p className="mb-2 flex items-center gap-1 text-sm font-medium">
              <Icon name="star" className="size-4" /> Favoris
            </p>
            <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto p-0.5">
              {dishes.map((d) => (
                <Chip key={d.id} active={value === d.name} onClick={() => setValue(d.name)}>
                  {d.name}
                </Chip>
              ))}
            </div>
          </div>
        )}
        <ErrorText>{error}</ErrorText>
        <div className="flex gap-2">
          <Button type="submit" className="flex-1" loading={pending}>
            Enregistrer
          </Button>
          {title && (
            <Button type="button" variant="danger" disabled={pending} onClick={() => save("")}>
              Retirer
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
