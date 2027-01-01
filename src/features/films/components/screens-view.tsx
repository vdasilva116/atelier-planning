"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { SearchInput } from "@/components/search-input";
import { Button, Chip } from "@/components/ui";
import { ShareCollection } from "@/features/collections/components/share-collection";
import { formatKey, formatMonth, monthOf } from "@/lib/dates";
import { matches } from "@/lib/search";
import type { Screen } from "../queries";
import type { ScreenKind, ScreenStatus } from "../schema";
import { progressText, STATUSES } from "../validation";
import { AddScreen } from "./add-screen";
import { Poster } from "./poster";
import { RatingText } from "./rating";
import { ScreenForm, SheetHeader } from "./screen-form";

const statusKeys = Object.keys(STATUSES) as ScreenStatus[];

export function ScreensView({
  slug,
  screens,
  today,
  canEdit,
  isOwner,
  sharePath,
}: {
  slug: string;
  screens: Screen[];
  today: string;
  canEdit: boolean;
  isOwner: boolean;
  sharePath: string | null;
}) {
  const [view, setView] = useState<ScreenStatus | "all" | "journal">("all");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<ScreenKind | null>(null);
  const [open, setOpen] = useState<Screen | "new" | null>(null);
  const both = new Set(screens.map((s) => s.kind)).size > 1;
  const list = screens.filter(
    (s) => (!both || !kind || s.kind === kind) && matches(query, s.title, s.year, s.maker),
  );
  const groups = statusKeys
    .filter((s) => view === "all" || s === view)
    .map((status) => ({ status, items: list.filter((s) => s.status === status) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Films et séries</h1>
        <div className="flex gap-2">
          {isOwner && <ShareCollection kind="films" path={sharePath} />}
          {canEdit && (
            <Button type="button" onClick={() => setOpen("new")}>
              <Icon name="plus" className="size-4" /> Ajouter
            </Button>
          )}
        </div>
      </div>
      {screens.length > 0 && (
        <div className="space-y-2">
          <SearchInput value={query} onChange={setQuery} label="Titre, réalisateur, année…" />
          <div className="flex flex-wrap gap-2">
            <Chip active={view === "all"} onClick={() => setView("all")}>
              Tous
            </Chip>
            {statusKeys.map((s) => (
              <Chip key={s} active={view === s} onClick={() => setView(s)}>
                {STATUSES[s]} <span>{list.filter((x) => x.status === s).length}</span>
              </Chip>
            ))}
            <Chip active={view === "journal"} onClick={() => setView("journal")}>
              Journal
            </Chip>
          </div>
          {both && (
            <div className="flex gap-2">
              {(["movie", "tv"] as const).map((k) => (
                <Chip
                  key={k}
                  active={kind === k}
                  className="h-8! px-3! text-xs!"
                  onClick={() => setKind(kind === k ? null : k)}
                >
                  {k === "movie" ? "Films seulement" : "Séries seulement"}
                </Chip>
              ))}
            </div>
          )}
        </div>
      )}
      {screens.length === 0 ? (
        <p className="text-ink-muted text-sm">
          {canEdit ? "Ajoute un film à voir, ou le dernier que tu as vu." : "Rien pour l’instant."}
        </p>
      ) : query.trim() && list.length === 0 ? (
        <p className="text-ink-muted text-sm">Aucun titre ne correspond à « {query.trim()} ».</p>
      ) : view === "journal" ? (
        <Journal screens={list} onOpen={setOpen} />
      ) : (
        groups.length === 0 && <p className="text-ink-muted text-sm">Rien ici.</p>
      )}
      {view !== "journal" &&
        groups.map(({ status, items }) => (
          <section key={status} className="space-y-3">
            <h2 className="text-xl font-semibold">{STATUSES[status]}</h2>
            <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-7">
              {items.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setOpen(s)}
                    className="group block w-full text-left"
                  >
                    <Poster
                      {...s}
                      className="shadow-soft group-hover:border-accent w-full transition"
                    />
                    <span className="mt-2 line-clamp-2 block text-sm font-semibold break-words">
                      {s.title}
                    </span>
                    <span className="text-ink-muted block text-xs">
                      {(status === "watching" && progressText(s)) || s.year}
                    </span>
                    <RatingText rating={s.rating} liked={s.liked} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      <p className="text-ink-muted text-xs">
        Fiches et affiches : TMDB. Ce produit utilise l’API de TMDB mais n’est ni approuvé ni
        certifié par TMDB.
      </p>
      {open === "new" && (
        <AddScreen
          slug={slug}
          today={today}
          screens={screens}
          status={view === "all" || view === "journal" ? "to_watch" : view}
          onClose={() => setOpen(null)}
        />
      )}
      {open && open !== "new" && (
        <Modal title={canEdit ? "Ma fiche" : "Fiche"} onClose={() => setOpen(null)}>
          {canEdit ? (
            <ScreenForm slug={slug} today={today} screen={open} onClose={() => setOpen(null)} />
          ) : (
            <div className="space-y-3 text-sm">
              <SheetHeader sheet={open} />
              <p className="text-ink-muted">
                {[STATUSES[open.status], progressText(open)].filter(Boolean).join(" · ")}
              </p>
              <RatingText rating={open.rating} liked={open.liked} />
              {open.review && <p className="break-words whitespace-pre-line">{open.review}</p>}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}

/** Ce qui a été vu, mois par mois, avec l'avis. */
function Journal({ screens, onOpen }: { screens: Screen[]; onOpen: (s: Screen) => void }) {
  const dated = screens.filter((s) => s.watchedOn);
  const months = [...new Set(dated.map((s) => monthOf(s.watchedOn!)))];
  if (!months.length) {
    return (
      <p className="text-ink-muted text-sm">Le journal se remplit avec ce qui est vu et daté.</p>
    );
  }
  return months.map((month) => (
    <section key={month} className="space-y-3">
      <h2 className="text-xl font-semibold first-letter:uppercase">{formatMonth(month)}</h2>
      <ul className="border-line bg-surface-raised divide-line divide-y rounded-lg border px-4">
        {dated
          .filter((s) => monthOf(s.watchedOn!) === month)
          .map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onOpen(s)}
                className="flex w-full items-start gap-4 py-3 text-left"
              >
                <span className="font-display w-7 shrink-0 text-center text-2xl font-semibold">
                  {formatKey(s.watchedOn!, { day: "numeric" })}
                </span>
                <Poster {...s} className="w-11 shrink-0 p-0.5! text-[6px]!" />
                <span className="min-w-0 space-y-0.5">
                  <span className="block text-sm font-semibold break-words">
                    {s.title} <span className="text-ink-muted font-normal">{s.year}</span>
                  </span>
                  <RatingText rating={s.rating} liked={s.liked} />
                  {s.review && (
                    <span className="text-ink-muted line-clamp-3 block text-sm break-words">
                      {s.review}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
      </ul>
    </section>
  ));
}
