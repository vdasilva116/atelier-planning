"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Button, cx, ErrorText } from "@/components/ui";
import { formatKey } from "@/lib/dates";
import { type ActionResult, useAction } from "@/lib/use-action";
import { skipRecurring } from "../actions";
import { formatCents, type Line, type SkippedLine } from "../money";
import type { Category } from "../queries";
import { FixedLineDialog, LineForm } from "./line-form";

export function BudgetLines({
  slug,
  account,
  month,
  today,
  joint,
  canEdit,
  canBePrivate,
  categories,
  lines,
  skipped,
}: {
  slug: string;
  account: string;
  month: string;
  today: string;
  joint: boolean;
  canEdit: boolean;
  canBePrivate: boolean;
  categories: Category[];
  lines: Line[];
  skipped: SkippedLine[];
}) {
  const [open, setOpen] = useState<Line | "new" | null>(null);
  const names = new Map(categories.map((c) => [c.id, c.name]));
  const close = () => setOpen(null);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Opérations</h2>
        {canEdit && (
          <Button type="button" onClick={() => setOpen("new")}>
            <Icon name="plus" className="size-4" /> Ajouter
          </Button>
        )}
      </div>
      {lines.length === 0 ? (
        <p className="text-ink-muted text-sm">Rien de noté ce mois-ci.</p>
      ) : (
        <ul className="border-line bg-surface-raised divide-line divide-y overflow-hidden rounded-lg border">
          {lines.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setOpen(l)}
                className="enabled:hover:bg-surface-sunken flex w-full items-center gap-3 px-4 py-3 text-left"
              >
                <span className="text-ink-muted w-12 shrink-0 text-xs">
                  {formatKey(l.date, { day: "numeric", month: "short" })}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold break-words">
                    {l.isPrivate && (
                      <Icon name="lock" className="mr-1 inline size-3.5 align-[-2px]" />
                    )}
                    {l.label}
                  </span>
                  <span className="text-ink-muted flex flex-wrap items-center gap-x-1.5 text-xs">
                    {l.fixed && (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="repeat" className="size-3" />
                        {l.date > today ? "Fixe, à venir" : "Fixe"}
                        {l.changed && " · modifiée ce mois-ci"}
                      </span>
                    )}
                    {[l.fixed && "", l.categoryId && names.get(l.categoryId), l.authorName]
                      .filter((v) => typeof v === "string")
                      .join(" · ")}
                  </span>
                </span>
                <span
                  className={cx(
                    "shrink-0 text-sm font-semibold tabular-nums",
                    l.kind === "income" && "text-accent",
                  )}
                >
                  {l.kind === "income" ? "+ " : "− "}
                  {formatCents(l.amountCents)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {skipped.length > 0 && (
        <div>
          <h3 className="text-ink-muted text-sm font-medium">Pas comptées ce mois-ci</h3>
          <ul className="divide-line divide-y">
            {skipped.map((l) => (
              <SkippedRow
                key={l.id}
                line={l}
                onRestore={
                  canEdit ? () => skipRecurring(slug, account, l.id, month, false) : undefined
                }
              />
            ))}
          </ul>
        </div>
      )}
      {open && open !== "new" && open.fixed && (
        <FixedLineDialog
          slug={slug}
          account={account}
          month={month}
          categories={categories}
          line={open}
          onClose={close}
        />
      )}
      {open && (open === "new" || !open.fixed) && (
        <LineForm
          slug={slug}
          account={account}
          joint={joint}
          canBePrivate={canBePrivate}
          categories={categories}
          line={open === "new" ? undefined : open}
          defaultDate={today.startsWith(month) ? today : `${month}-01`}
          onClose={close}
        />
      )}
    </section>
  );
}

function SkippedRow({
  line,
  onRestore,
}: {
  line: SkippedLine;
  onRestore?: () => Promise<ActionResult>;
}) {
  const { pending, error, run } = useAction();
  return (
    <li className="py-2 text-sm">
      <div className="flex items-center gap-3">
        <span className="text-ink-muted min-w-0 flex-1 break-words">
          {line.label} · {formatCents(line.amountCents)}
        </span>
        {onRestore && (
          <Button
            type="button"
            variant="secondary"
            className="h-9! px-3!"
            loading={pending}
            aria-label={`Remettre ${line.label}`}
            onClick={() => run(onRestore)}
          >
            Remettre
          </Button>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
    </li>
  );
}
