"use client";

import { type FormEvent, useState } from "react";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, CheckRow, Chip, ErrorText, Field, Input, Select } from "@/components/ui";
import { formatMonth, monthOf } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import {
  addRecurring,
  changeRecurring,
  deleteEntry,
  saveEntry,
  skipRecurring,
  stopRecurring,
} from "../actions";
import type { Line } from "../money";
import type { Category } from "../queries";

const euroInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

type Context = { slug: string; account: string; month: string };

/** Ajout ou modification d'une dépense, d'un revenu, ou d'une ligne fixe mensuelle. */
export function LineForm({
  slug,
  account,
  joint,
  canBePrivate,
  categories,
  line,
  defaultDate,
  onClose,
}: Omit<Context, "month"> & {
  joint: boolean;
  canBePrivate: boolean;
  categories: Category[];
  line?: Line;
  defaultDate: string;
  onClose: () => void;
}) {
  const [kind, setKind] = useState(line?.kind ?? "expense");
  const [monthly, setMonthly] = useState(false);
  const saving = useAction();
  const deleting = useAction();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const date = String(data.get("date"));
    const input = {
      kind,
      label: data.get("label"),
      amountCents: data.get("amount"),
      categoryId: kind === "expense" ? data.get("categoryId") : null,
      isPrivate: data.get("isPrivate") === "on",
    };
    saving.run(
      () =>
        monthly
          ? addRecurring(slug, account, {
              ...input,
              dayOfMonth: date.slice(8),
              startMonth: monthOf(date),
            })
          : saveEntry(slug, account, line?.id ?? null, { ...input, date }),
      onClose,
    );
  }

  return (
    <Modal title={line ? "Modifier la ligne" : "Nouvelle ligne"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex gap-2">
          <Chip active={kind === "expense"} onClick={() => setKind("expense")}>
            Dépense
          </Chip>
          <Chip active={kind === "income"} onClick={() => setKind("income")}>
            {joint ? "Versement" : "Revenu"}
          </Chip>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-3">
          <Field label="Nom">
            <Input
              name="label"
              required
              maxLength={120}
              defaultValue={line?.label}
              placeholder={kind === "expense" ? "Courses" : joint ? "Virement" : "Salaire"}
              autoFocus={!line}
            />
          </Field>
          <Field label="Montant (€)">
            <Input
              name="amount"
              required
              inputMode="decimal"
              autoComplete="off"
              placeholder="12,50"
              defaultValue={line ? euroInput(line.amountCents) : ""}
            />
          </Field>
        </div>
        {kind === "expense" && (
          <CategorySelect categories={categories} defaultValue={line?.categoryId} />
        )}
        <Field label={monthly ? "Premier prélèvement" : "Date"}>
          <Input name="date" type="date" required defaultValue={line?.date ?? defaultDate} />
        </Field>
        {!line && (
          <CheckRow
            label="Se répète tous les mois"
            hint="Loyer, abonnement, salaire… compté automatiquement chaque mois."
            checked={monthly}
            onChange={(e) => setMonthly(e.target.checked)}
          />
        )}
        {canBePrivate && (
          <CheckRow
            name="isPrivate"
            label="Privée"
            hint="Les autres ne la verront pas, et elle sera absente de leurs totaux."
            defaultChecked={line?.isPrivate}
          />
        )}
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        {line && (
          <div className="text-center">
            <ConfirmButton
              loading={deleting.pending}
              onConfirm={() => deleting.run(() => deleteEntry(slug, account, line.id), onClose)}
            >
              Supprimer
            </ConfirmButton>
          </div>
        )}
      </form>
    </Modal>
  );
}

/** Une ligne fixe se change pour un seul mois, ou pour ce mois et tous les suivants. */
export function FixedLineDialog({
  slug,
  account,
  month,
  categories,
  line,
  onClose,
}: Context & { categories: Category[]; line: Line; onClose: () => void }) {
  const [scope, setScope] = useState<"month" | "following">("month");
  const saving = useAction();
  const skipping = useAction();
  const stopping = useAction();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const input = {
      label: data.get("label"),
      amountCents: data.get("amount"),
      dayOfMonth: data.get("dayOfMonth"),
      categoryId: data.get("categoryId"),
    };
    saving.run(() => changeRecurring(slug, account, line.id, month, scope, input), onClose);
  }
  const skip = (skipped: boolean) =>
    skipping.run(() => skipRecurring(slug, account, line.id, month, skipped), onClose);

  return (
    <Modal title="Modifier la ligne fixe" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Chip active={scope === "month"} onClick={() => setScope("month")}>
            Ce mois seulement
          </Chip>
          <Chip active={scope === "following"} onClick={() => setScope("following")}>
            Ce mois et les suivants
          </Chip>
        </div>
        <Field label="Nom">
          <Input name="label" required maxLength={120} defaultValue={line.label} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Montant (€)">
            <Input
              name="amount"
              required
              inputMode="decimal"
              autoComplete="off"
              defaultValue={euroInput(line.amountCents)}
            />
          </Field>
          <Field label="Jour du mois">
            <Input
              name="dayOfMonth"
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={31}
              defaultValue={line.dayOfMonth}
            />
          </Field>
        </div>
        {scope === "following" && line.kind === "expense" && (
          <CategorySelect categories={categories} defaultValue={line.categoryId} />
        )}
        <p className="text-ink-muted text-sm">
          {scope === "month"
            ? `Seul ${formatMonth(month)} change. Les autres restent comme d’habitude.`
            : `Le changement s’applique à partir de ${formatMonth(month)}. Les mois d’avant ne bougent pas.`}
        </p>
        <ErrorText>{saving.error ?? skipping.error ?? stopping.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        <div className="flex flex-col items-center gap-1">
          {line.changed && (
            <Button
              type="button"
              variant="ghost"
              disabled={skipping.pending}
              onClick={() => skip(false)}
            >
              Remettre comme d’habitude
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            disabled={skipping.pending}
            onClick={() => skip(true)}
          >
            Ne pas compter ce mois-ci
          </Button>
          <ConfirmButton
            loading={stopping.pending}
            onConfirm={() =>
              stopping.run(() => stopRecurring(slug, account, line.id, month), onClose)
            }
          >
            Arrêter à partir de {formatMonth(month)}
          </ConfirmButton>
        </div>
      </form>
    </Modal>
  );
}

function CategorySelect({
  categories,
  defaultValue,
}: {
  categories: Category[];
  defaultValue?: string | null;
}) {
  return (
    <Field label="Catégorie">
      <Select name="categoryId" defaultValue={defaultValue ?? ""}>
        <option value="">Sans catégorie</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
    </Field>
  );
}
