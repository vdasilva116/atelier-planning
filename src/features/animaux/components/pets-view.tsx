"use client";

import { type ReactNode, useState } from "react";
import { Icon } from "@/components/icons";
import { Button, Card } from "@/components/ui";
import type { Care, Pet, Pets, Supply, Taste } from "../queries";
import { petAge, type Verdict, VERDICTS } from "../rules";
import { SPECIES } from "../validation";
import { CareForm, PetForm, SupplyForm, TasteForm } from "./pet-forms";
import { CareRow, PetIcon, SupplyRow, TasteRow } from "./pet-lists";

type Open =
  | { kind: "pet"; item?: Pet }
  | { kind: "supply"; item?: Supply }
  | { kind: "taste"; item?: Taste }
  | { kind: "care"; item?: Care };

export function PetsView({
  slug,
  today,
  canEdit,
  pets,
  supplies,
  cares,
  tastes,
}: Pets & { slug: string; today: string; canEdit: boolean }) {
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  const edit = (next: Open) => (canEdit ? () => setOpen(next) : undefined);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">Animaux</h1>
        {canEdit && (
          <Button type="button" onClick={() => setOpen({ kind: "pet" })}>
            <Icon name="plus" className="size-4" /> Animal
          </Button>
        )}
      </div>

      {pets.length === 0 ? (
        <p className="text-ink-muted text-sm">
          {canEdit
            ? "Ajoute ton premier animal pour suivre ses croquettes, sa litière et ses soins."
            : "Pas d’animal pour l’instant."}
        </p>
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pets.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={edit({ kind: "pet", item: p })}
                  className="border-line bg-surface-raised enabled:hover:bg-surface-sunken flex h-full w-full items-center gap-3 rounded-md border px-4 py-3 text-left"
                >
                  <PetIcon />
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{p.name}</span>
                    <span className="text-ink-muted block text-sm">
                      {[SPECIES[p.species], petAge(p.birthDate, today)].filter(Boolean).join(" · ")}
                    </span>
                    {p.note && (
                      <span className="text-ink-muted mt-1 block text-xs break-words whitespace-pre-line">
                        {p.note}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="grid gap-5 md:grid-cols-2 md:items-start">
            <Section
              title="Réserves"
              empty="Croquettes, pâtée, litière… rien de noté."
              count={supplies.length}
              onAdd={edit({ kind: "supply" })}
            >
              {supplies.map((s) => (
                <SupplyRow
                  key={s.id}
                  slug={slug}
                  pets={pets}
                  supply={s}
                  canEdit={canEdit}
                  onEdit={edit({ kind: "supply", item: s })}
                />
              ))}
            </Section>
            <Section
              title="Soins"
              empty="Vaccin, vermifuge, vétérinaire… rien de noté."
              count={cares.length}
              onAdd={edit({ kind: "care" })}
            >
              {cares.map((c) => (
                <CareRow
                  key={c.id}
                  slug={slug}
                  pets={pets}
                  care={c}
                  today={today}
                  canEdit={canEdit}
                  onEdit={edit({ kind: "care", item: c })}
                />
              ))}
            </Section>
            <Section
              title="Goûts"
              empty="Note les pâtées qui plaisent, et celles à ne plus racheter."
              count={tastes.length}
              onAdd={edit({ kind: "taste" })}
            >
              {(Object.keys(VERDICTS) as Verdict[]).map((verdict) => {
                const list = tastes.filter((t) => t.verdict === verdict);
                return (
                  list.length > 0 && (
                    <li key={verdict} className="py-3 first:pt-0 last:pb-0">
                      <h3 className="text-ink-muted text-xs">{VERDICTS[verdict]}</h3>
                      <ul>
                        {list.map((t) => (
                          <TasteRow
                            key={t.id}
                            slug={slug}
                            pets={pets}
                            taste={t}
                            canEdit={canEdit}
                            onEdit={edit({ kind: "taste", item: t })}
                          />
                        ))}
                      </ul>
                    </li>
                  )
                );
              })}
            </Section>
          </div>
        </>
      )}

      {open?.kind === "pet" && <PetForm slug={slug} pet={open.item} onClose={close} />}
      {open?.kind === "supply" && (
        <SupplyForm slug={slug} pets={pets} today={today} supply={open.item} onClose={close} />
      )}
      {open?.kind === "taste" && (
        <TasteForm slug={slug} pets={pets} taste={open.item} onClose={close} />
      )}
      {open?.kind === "care" && (
        <CareForm slug={slug} pets={pets} today={today} care={open.item} onClose={close} />
      )}
    </div>
  );
}

function Section({
  title,
  empty,
  count,
  onAdd,
  children,
}: {
  title: string;
  empty: string;
  count: number;
  onAdd?: () => void;
  children: ReactNode;
}) {
  return (
    <Card className="min-w-0 max-sm:p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        {onAdd && (
          <Button type="button" variant="ghost" className="h-9 px-3" onClick={onAdd}>
            <Icon name="plus" className="size-4" /> Ajouter
          </Button>
        )}
      </div>
      {count ? (
        <ul className="divide-line divide-y">{children}</ul>
      ) : (
        <p className="text-ink-muted text-sm">{empty}</p>
      )}
    </Card>
  );
}
