"use client";

import { type FormEvent, useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, ErrorText, Field, Input, Textarea } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { deleteDish, saveDish } from "../actions";
import type { Dish } from "../queries";

export function DishList({
  slug,
  dishes,
  canEdit,
}: {
  slug: string;
  dishes: Dish[];
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState<Dish | "new" | null>(null);
  return (
    <div className="space-y-4">
      {dishes.length === 0 && (
        <p className="text-ink-muted text-sm">
          Enregistre tes plats habituels avec leurs ingrédients : ils se choisissent en un clic et
          remplissent la liste de courses.
        </p>
      )}
      <ul className="flex flex-wrap gap-2">
        {dishes.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => setEditing(d)}
              className="border-line bg-surface-raised enabled:hover:border-accent rounded-md border px-4 py-2 text-left text-sm"
            >
              <span className="block font-semibold break-words">{d.name}</span>
              <span className="text-ink-muted text-xs">
                {d.ingredients.length
                  ? `${d.ingredients.length} ingrédient${d.ingredients.length > 1 ? "s" : ""}`
                  : "Sans ingrédients"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {canEdit && (
        <Button type="button" variant="secondary" onClick={() => setEditing("new")}>
          <Icon name="plus" className="size-4" /> Plat favori
        </Button>
      )}
      {editing && (
        <EditDish
          slug={slug}
          dish={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function EditDish({
  slug,
  dish,
  onClose,
}: {
  slug: string;
  dish: Dish | null;
  onClose: () => void;
}) {
  const saving = useAction();
  const deleting = useAction();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    saving.run(() => saveDish(slug, dish?.id ?? null, data), onClose);
  }
  return (
    <Modal title={dish ? "Modifier le plat" : "Nouveau plat favori"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nom">
          <Input name="name" required maxLength={120} defaultValue={dish?.name} />
        </Field>
        <Field label="Ingrédients" hint="Un par ligne.">
          <Textarea
            name="ingredients"
            rows={7}
            maxLength={4000}
            defaultValue={dish?.ingredients.join("\n")}
            placeholder={"Pâtes\nLardons\nParmesan"}
          />
        </Field>
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        {dish && (
          <div className="text-center">
            <ConfirmButton
              loading={deleting.pending}
              onConfirm={() => deleting.run(() => deleteDish(slug, dish.id), onClose)}
            >
              Supprimer
            </ConfirmButton>
          </div>
        )}
      </form>
    </Modal>
  );
}
