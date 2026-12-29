"use client";

import { type FormEvent, useState } from "react";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, CheckRow, Chip, ErrorText, Field, Input, Select } from "@/components/ui";
import { formatMonth, monthOf } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { addRecurring, deleteEntry, saveEntry, stopRecurring } from "../actions";
import { formatCents, type Line } from "../money";
import type { Category } from "../queries";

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
              defaultValue={line ? (line.amountCents / 100).toFixed(2).replace(".", ",") : ""}
            />
          </Field>
        </div>
        {kind === "expense" && (
          <Field label="Catégorie">
            <Select name="categoryId" defaultValue={line?.categoryId ?? ""}>
              <option value="">Sans catégorie</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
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

export function FixedLineDialog({
  slug,
  account,
  month,
  line,
  onClose,
}: Context & { line: Line; onClose: () => void }) {
  const { pending, error, run } = useAction();
  return (
    <Modal title={line.label} onClose={onClose}>
      <div className="space-y-4 text-sm">
        <p>
          <strong>{formatCents(line.amountCents)}</strong>, le {Number(line.date.slice(8))} de
          chaque mois.
        </p>
        <p className="text-ink-muted">
          Si le montant change, arrête cette ligne puis crée-en une nouvelle : les mois passés
          gardent le bon montant.
        </p>
        <ErrorText>{error}</ErrorText>
        <ConfirmButton
          loading={pending}
          onConfirm={() => run(() => stopRecurring(slug, account, line.id, month), onClose)}
        >
          Arrêter à partir de {formatMonth(month)}
        </ConfirmButton>
      </div>
    </Modal>
  );
}
