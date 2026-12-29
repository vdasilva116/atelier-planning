"use client";

import { type FormEvent, useState } from "react";
import { ConfirmButton } from "@/components/modal";
import { Button, Chip, ErrorText, Field, Input, Textarea } from "@/components/ui";
import { formatMinutes } from "@/features/sport/validation";
import { useAction } from "@/lib/use-action";
import { deleteScreen, saveScreen } from "../actions";
import type { Screen } from "../queries";
import type { ScreenStatus } from "../schema";
import { KINDS, type Sheet } from "../validation";
import { Poster } from "./poster";
import { Heart, RatingInput } from "./rating";

/** Affiche, titre, réalisation et résumé. */
export function SheetHeader({ sheet: s }: { sheet: Sheet }) {
  const facts = [
    KINDS[s.kind],
    s.year,
    s.minutes && formatMinutes(s.minutes),
    s.seasons && `${s.seasons} saison${s.seasons > 1 ? "s" : ""}`,
  ];
  return (
    <div className="flex gap-4">
      <Poster {...s} className="w-24 shrink-0 self-start" />
      <div className="min-w-0 text-sm">
        <p className="font-display text-lg leading-tight font-semibold break-words">{s.title}</p>
        <p className="text-ink-muted mt-1">{facts.filter(Boolean).join(" · ")}</p>
        {s.maker && <p className="mt-1 break-words">De {s.maker}</p>}
        {s.overview && (
          <details className="mt-2">
            <summary className="text-ink-muted cursor-pointer">Résumé</summary>
            <p className="mt-1 break-words">{s.overview}</p>
          </details>
        )}
      </div>
    </div>
  );
}

export function ScreenForm({
  slug,
  today,
  screen,
  draft,
  status: initial = "to_watch",
  onClose,
}: {
  slug: string;
  today: string;
  screen?: Screen;
  draft?: Sheet;
  status?: ScreenStatus;
  onClose: () => void;
}) {
  const sheet = (screen ?? draft)!;
  const [kind, setKind] = useState(sheet.kind);
  const [chosen, setStatus] = useState<ScreenStatus>(screen?.status ?? initial);
  const status = kind === "movie" && chosen === "watching" ? "to_watch" : chosen;
  const [rating, setRating] = useState(screen?.rating ?? null);
  const [liked, setLiked] = useState(screen?.liked ?? false);
  const saving = useAction();
  const deleting = useAction();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const { tmdbId, title, year, maker, overview, minutes, seasons, posterPath } = sheet;
    saving.run(
      () =>
        saveScreen(slug, screen?.id ?? null, {
          ...{ tmdbId, title, year, maker, overview, minutes, seasons, posterPath },
          ...data, // les champs remplis à la main passent devant
          ...{ kind, status, rating, liked },
        }),
      onClose,
    );
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      {sheet.tmdbId ? (
        <SheetHeader sheet={sheet} />
      ) : (
        <>
          <div className="flex gap-2">
            {(["movie", "tv"] as const).map((k) => (
              <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
                {KINDS[k]}
              </Chip>
            ))}
          </div>
          <Field label="Titre">
            <Input name="title" required maxLength={300} defaultValue={sheet.title} />
          </Field>
          <div className="grid grid-cols-[1fr_7rem] gap-4">
            <Field label={kind === "movie" ? "Réalisation" : "Création"}>
              <Input name="maker" maxLength={200} defaultValue={sheet.maker ?? ""} />
            </Field>
            <Field label="Année">
              <Input
                name="year"
                type="number"
                inputMode="numeric"
                defaultValue={sheet.year ?? ""}
              />
            </Field>
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <Chip active={status === "to_watch"} onClick={() => setStatus("to_watch")}>
          À voir
        </Chip>
        {kind === "tv" && (
          <Chip active={status === "watching"} onClick={() => setStatus("watching")}>
            En cours
          </Chip>
        )}
        <Chip active={status === "watched"} onClick={() => setStatus("watched")}>
          {kind === "tv" ? "Vue" : "Vu"}
        </Chip>
      </div>
      {status === "watching" && (
        <div className="grid grid-cols-2 gap-4">
          {(["season", "episode"] as const).map((name) => (
            <Field key={name} label={name === "season" ? "Saison" : "Épisode"}>
              <Input
                name={name}
                type="number"
                inputMode="numeric"
                min={1}
                defaultValue={screen?.[name] ?? 1}
              />
            </Field>
          ))}
        </div>
      )}
      {status === "watched" && (
        <>
          <fieldset>
            <legend className="text-sm font-medium">Ma note</legend>
            <div className="flex items-center justify-between gap-3">
              <RatingInput value={rating} onChange={setRating} />
              <Chip
                active={liked}
                aria-label="Coup de cœur"
                onClick={() => setLiked(!liked)}
                className="px-3!"
              >
                <Heart filled={liked} className="size-5" />
              </Chip>
            </div>
            <p className="text-ink-muted text-xs">Touche deux fois une étoile pour une demie.</p>
          </fieldset>
          <Field label={`${kind === "tv" ? "Terminée" : "Vu"} le`}>
            <Input
              name="watchedOn"
              type="date"
              defaultValue={screen?.status === "watched" ? (screen.watchedOn ?? "") : today}
            />
          </Field>
        </>
      )}
      <Field label={status === "watched" ? "Mon avis (facultatif)" : "Notes (facultatif)"}>
        <Textarea name="review" rows={3} maxLength={4000} defaultValue={screen?.review ?? ""} />
      </Field>
      <ErrorText>{saving.error ?? deleting.error}</ErrorText>
      <Button type="submit" className="w-full" loading={saving.pending}>
        Enregistrer
      </Button>
      {screen && (
        <div className="text-center">
          <ConfirmButton
            loading={deleting.pending}
            onConfirm={() => deleting.run(() => deleteScreen(slug, screen.id), onClose)}
          >
            Supprimer
          </ConfirmButton>
        </div>
      )}
    </form>
  );
}
