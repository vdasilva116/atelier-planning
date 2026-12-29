"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { Button, ErrorText, Input } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { getScreenSheet, searchScreens } from "../actions";
import type { Screen } from "../queries";
import type { ScreenStatus } from "../schema";
import { KINDS, type Sheet, STATUSES } from "../validation";
import { Poster } from "./poster";
import { ScreenForm } from "./screen-form";

/** Étape 1 : chercher. Étape 2 : à voir, en cours ou vu. */
export function AddScreen({
  slug,
  today,
  screens,
  status,
  onClose,
}: {
  slug: string;
  today: string;
  screens: Screen[];
  status: ScreenStatus;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [found, setFound] = useState<Sheet[]>();
  const [chosen, setChosen] = useState<Sheet>();
  const { pending, error, run } = useAction();
  const saved = (s: Sheet) =>
    s.tmdbId ? screens.find((o) => o.kind === s.kind && o.tmdbId === s.tmdbId) : undefined;
  const owned = chosen && saved(chosen);

  function search() {
    setFound(undefined);
    run(async () => {
      const result = await searchScreens(text);
      setFound(result.found);
      return result;
    });
  }
  const choose = (s: Sheet) =>
    run(async () => {
      // Si la fiche complète ne vient pas, celle de la recherche suffit.
      const { sheet } = await getScreenSheet(s.kind, s.tmdbId!);
      setChosen(sheet ?? s);
      return {};
    });

  return (
    <Modal title="Ajouter un film ou une série" onClose={onClose}>
      {chosen ? (
        <div className="space-y-4">
          {owned && (
            <p className="bg-accent-soft rounded-md px-4 py-3 text-sm">
              Déjà dans la liste, rangé dans « {STATUSES[owned.status]} ».
            </p>
          )}
          <ScreenForm slug={slug} today={today} draft={chosen} status={status} onClose={onClose} />
        </div>
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!pending) search();
            }}
            className="flex gap-2"
          >
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Titre, acteur, réalisatrice…"
              aria-label="Titre ou personne"
              enterKeyHint="search"
              maxLength={200}
              required
            />
            <Button type="submit" loading={pending}>
              Chercher
            </Button>
          </form>
          {found?.length === 0 && (
            <p role="status" className="text-ink-muted text-sm">
              Aucun film ni série trouvé.
            </p>
          )}
          <ErrorText>{error}</ErrorText>
          {found && found.length > 0 && (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {found.map((s) => (
                <li key={`${s.kind}${s.tmdbId}`}>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => choose(s)}
                    className="group block w-full text-left"
                  >
                    <Poster {...s} className="group-hover:border-accent w-full transition" />
                    <span className="mt-1.5 line-clamp-2 block text-xs font-semibold break-words">
                      {s.title}
                    </span>
                    <span className="text-ink-muted block text-xs">
                      {[KINDS[s.kind], s.year].filter(Boolean).join(" · ")}
                    </span>
                    {saved(s) && <span className="text-accent block text-xs">Déjà ajouté</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            disabled={pending}
            onClick={() =>
              setChosen({
                kind: "movie",
                tmdbId: null,
                title: text,
                year: null,
                maker: null,
                overview: null,
                minutes: null,
                seasons: null,
                posterPath: null,
              })
            }
          >
            Remplir à la main
          </Button>
        </div>
      )}
    </Modal>
  );
}
