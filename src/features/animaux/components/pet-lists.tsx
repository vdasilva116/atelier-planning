"use client";

import { Icon } from "@/components/icons";
import { Button, cx, ErrorText } from "@/components/ui";
import { formatKey, relativeDay } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { doCare, restockSupply, shopForSupply, shopForTaste } from "../actions";
import type { Care, Pet, Supply, Taste } from "../queries";
import { LOW_DAYS, REPEATS } from "../rules";

/** Nom de l'animal concerné, inutile s'il n'y en a qu'un. */
const petName = (pets: Pet[], petId: string | null) =>
  petId && pets.length > 1 ? pets.find((p) => p.id === petId)?.name : null;

const leftText = (left: number) =>
  left <= 0 ? "Terminé" : left === 1 ? "Encore 1 jour" : `Encore ${left} jours`;

type Row = { slug: string; pets: Pet[]; canEdit: boolean; onEdit?: () => void };

export function SupplyRow({ slug, pets, supply: s, canEdit, onEdit }: Row & { supply: Supply }) {
  const shopping = useAction();
  const restocking = useAction();
  const low = s.left !== null && s.left <= LOW_DAYS;
  const about = [s.detail, petName(pets, s.petId)].filter(Boolean).join(" · ");
  return (
    <li className="space-y-2.5 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          disabled={!onEdit}
          onClick={onEdit}
          className="min-w-0 flex-1 text-left enabled:cursor-pointer"
        >
          <span className="block text-sm font-semibold break-words">{s.name}</span>
          {about && <span className="text-ink-muted block text-xs break-words">{about}</span>}
        </button>
        {s.left !== null && (
          <span
            className={cx("shrink-0 text-xs", low ? "text-danger font-semibold" : "text-ink-muted")}
          >
            {leftText(s.left)}
          </span>
        )}
      </div>
      {s.left !== null && s.lastsDays !== null && (
        <div className="bg-surface-sunken h-1.5 overflow-hidden rounded-full" aria-hidden="true">
          <div
            className={cx("h-full rounded-full", low ? "bg-danger" : "bg-accent")}
            style={{ width: `${Math.min(100, Math.max(0, (s.left / s.lastsDays) * 100))}%` }}
          />
        </div>
      )}
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            className="h-9 px-3"
            loading={shopping.pending}
            disabled={s.inShoppingList}
            onClick={() => shopping.run(() => shopForSupply(slug, s.id))}
          >
            {s.inShoppingList ? "Dans les courses" : "Mettre aux courses"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-9 px-3"
            loading={restocking.pending}
            onClick={() => restocking.run(() => restockSupply(slug, s.id))}
          >
            Nouveau paquet
          </Button>
        </div>
      )}
      <ErrorText>{shopping.error ?? restocking.error}</ErrorText>
    </li>
  );
}

export function CareRow({
  slug,
  pets,
  care: c,
  today,
  canEdit,
  onEdit,
}: Row & { care: Care; today: string }) {
  const { pending, error, run } = useAction();
  const about = [petName(pets, c.petId), c.repeat && REPEATS[c.repeat]].filter(Boolean).join(" · ");
  const short = (key: string) =>
    formatKey(key, { day: "numeric", month: "short", year: "numeric" });
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!onEdit}
          onClick={onEdit}
          className="min-w-0 flex-1 text-left enabled:cursor-pointer"
        >
          <span className="block text-sm font-semibold break-words">{c.title}</span>
          {about && <span className="text-ink-muted block text-xs">{about}</span>}
          <span
            className={cx(
              "block text-xs",
              c.nextOn && c.nextOn < today
                ? "text-danger font-semibold"
                : c.nextOn === today
                  ? "text-accent font-semibold"
                  : "text-ink-muted",
            )}
          >
            {!c.nextOn
              ? `Fait le ${short(c.lastDoneOn ?? today)}`
              : c.nextOn < today
                ? `En retard, prévu ${relativeDay(c.nextOn, today)}`
                : c.nextOn.slice(0, 4) === today.slice(0, 4)
                  ? `Prévu ${relativeDay(c.nextOn, today)}`
                  : `Prévu le ${short(c.nextOn)}`}
          </span>
        </button>
        {canEdit && c.nextOn && (
          <Button
            type="button"
            variant="secondary"
            className="h-9 shrink-0 px-3"
            loading={pending}
            aria-label={`${c.title} : fait`}
            onClick={() => run(() => doCare(slug, c.id))}
          >
            Fait
          </Button>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
    </li>
  );
}

export function TasteRow({ slug, pets, taste: t, canEdit, onEdit }: Row & { taste: Taste }) {
  const { pending, error, run } = useAction();
  const about = [petName(pets, t.petId), t.note].filter(Boolean).join(" · ");
  return (
    <li className="py-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!onEdit}
          onClick={onEdit}
          className="min-w-0 flex-1 text-left enabled:cursor-pointer"
        >
          <span className="block text-sm font-semibold break-words">{t.name}</span>
          {about && <span className="text-ink-muted block text-xs break-words">{about}</span>}
        </button>
        {canEdit && t.verdict !== "no" && (
          <Button
            type="button"
            variant="secondary"
            className="h-9 shrink-0 px-3"
            loading={pending}
            disabled={t.inShoppingList}
            aria-label={`${t.name} : ${t.inShoppingList ? "dans les courses" : "mettre aux courses"}`}
            onClick={() => run(() => shopForTaste(slug, t.id))}
          >
            {t.inShoppingList ? "Dans les courses" : "Aux courses"}
          </Button>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
    </li>
  );
}

/** Sur l'accueil : seulement ce qui presse. */
export function PetAlerts({
  slug,
  today,
  canEdit,
  pets,
  supplies,
  cares,
}: {
  slug: string;
  today: string;
  canEdit: boolean;
  pets: Pet[];
  supplies: Supply[];
  cares: Care[];
}) {
  return (
    <ul className="divide-line divide-y">
      {cares.map((care) => (
        <CareRow key={care.id} {...{ slug, pets, care, today, canEdit }} />
      ))}
      {supplies.map((supply) => (
        <SupplyRow key={supply.id} {...{ slug, pets, supply, canEdit }} />
      ))}
    </ul>
  );
}

export function PetIcon() {
  return (
    <span className="bg-accent-soft text-accent flex size-11 shrink-0 items-center justify-center rounded-full">
      <Icon name="paw" className="size-6" />
    </span>
  );
}
