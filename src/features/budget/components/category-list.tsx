"use client";

import { type FormEvent, useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, cx, ErrorText, Field, Input } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { deleteCategory, saveCategory } from "../actions";
import { formatCents } from "../money";
import type { Category } from "../queries";

type Row = Category & { spent: number };

export function CategoryList({
  slug,
  account,
  rows,
  uncategorized,
  canEdit,
}: {
  slug: string;
  account: string;
  rows: Row[];
  uncategorized: number;
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  return (
    <div className="space-y-1">
      <ul>
        {rows.map((c) => {
          const over = c.limitCents !== null && c.spent > c.limitCents;
          return (
            <li key={c.id}>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setEditing(c)}
                className="enabled:hover:bg-surface-sunken -mx-2 block w-[calc(100%+1rem)] rounded-md px-2 py-2 text-left"
              >
                <span className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 break-words">{c.name}</span>
                  <span
                    className={cx(
                      "shrink-0 tabular-nums",
                      over ? "text-danger font-semibold" : "text-ink-muted",
                    )}
                  >
                    {formatCents(c.spent)}
                    {c.limitCents !== null && ` / ${formatCents(c.limitCents)}`}
                  </span>
                </span>
                {c.limitCents !== null && (
                  <span className="bg-surface-sunken mt-1.5 block h-2 overflow-hidden rounded-full">
                    <span
                      className={cx("block h-full rounded-full", over ? "bg-danger" : "bg-accent")}
                      style={{ width: `${Math.min(100, (c.spent / c.limitCents) * 100)}%` }}
                    />
                  </span>
                )}
                {over && c.limitCents !== null && (
                  <span className="text-danger mt-1 block text-xs">
                    Dépassé de {formatCents(c.spent - c.limitCents)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {uncategorized > 0 && (
        <p className="text-ink-muted flex justify-between py-2 text-sm">
          <span>Sans catégorie</span>
          <span className="tabular-nums">{formatCents(uncategorized)}</span>
        </p>
      )}
      {canEdit && (
        <>
          <p className="text-ink-muted text-xs">
            Touche une catégorie pour lui donner un plafond par mois.
          </p>
          <Button
            type="button"
            variant="ghost"
            className="-ml-2 px-2!"
            onClick={() => setEditing("new")}
          >
            <Icon name="plus" className="size-4" /> Catégorie
          </Button>
        </>
      )}
      {editing && (
        <EditCategory
          slug={slug}
          account={account}
          category={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function EditCategory({
  slug,
  account,
  category,
  onClose,
}: {
  slug: string;
  account: string;
  category: Category | null;
  onClose: () => void;
}) {
  const saving = useAction();
  const deleting = useAction();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    saving.run(() => saveCategory(slug, account, category?.id ?? null, data), onClose);
  }
  return (
    <Modal title={category ? "Modifier la catégorie" : "Nouvelle catégorie"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nom">
          <Input name="name" required maxLength={40} defaultValue={category?.name} />
        </Field>
        <Field label="Plafond par mois, en € (facultatif)">
          <Input
            name="limitCents"
            inputMode="decimal"
            autoComplete="off"
            placeholder="250"
            defaultValue={
              category?.limitCents ? String(category.limitCents / 100).replace(".", ",") : ""
            }
          />
        </Field>
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        {category && (
          <div className="text-center">
            <ConfirmButton
              loading={deleting.pending}
              confirm="Supprimer ? Les dépenses sont gardées."
              onConfirm={() =>
                deleting.run(() => deleteCategory(slug, account, category.id), onClose)
              }
            >
              Supprimer
            </ConfirmButton>
          </div>
        )}
      </form>
    </Modal>
  );
}
