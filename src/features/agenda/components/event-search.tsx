"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { Button, ErrorText, Input } from "@/components/ui";
import { formatKey } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { fullTitle } from "../occurrences";
import { type FoundEvent, searchEvents } from "../actions";

/** Retrouver un événement, passé ou à venir, et ouvrir son jour. */
export function EventSearch({
  slug,
  dayHref,
  className,
}: {
  slug: string;
  dayHref: (day: string) => string;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<{ coming: FoundEvent[]; past: FoundEvent[] }>();
  const { pending, error, run } = useAction();
  const close = () => {
    setOpen(false);
    setFound(undefined);
  };
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const query = String(new FormData(e.currentTarget).get("query"));
    run(async () => {
      const result = await searchEvents(slug, query);
      setFound(result.found);
      return result;
    });
  }
  const group = (title: string, list: FoundEvent[]) =>
    list.length > 0 && (
      <section>
        <h3 className="text-ink-muted mb-1 text-xs">{title}</h3>
        <ul className="divide-line divide-y">
          {list.map((o) => (
            <li key={o.key}>
              <Link
                href={dayHref(o.date)}
                onClick={close}
                className="hover:bg-surface-sunken -mx-2 flex items-baseline gap-3 rounded-md px-2 py-2.5 text-sm"
              >
                <span className="text-ink-muted w-28 shrink-0 text-xs">
                  {formatKey(o.date, { day: "numeric", month: "short", year: "numeric" })}
                  {o.time && <span className="block">{o.time}</span>}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold break-words">{fullTitle(o)}</span>
                  {o.location && (
                    <span className="text-ink-muted block text-xs break-words">{o.location}</span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label="Chercher un événement"
        onClick={() => setOpen(true)}
      >
        <Icon name="search" />
      </button>
      {open && (
        <Modal title="Chercher un événement" onClose={close}>
          <div className="space-y-4">
            <form onSubmit={submit} className="flex gap-2">
              <Input
                name="query"
                type="search"
                required
                maxLength={100}
                placeholder="Dentiste, marketing, amphi B…"
                aria-label="Titre ou lieu"
                enterKeyHint="search"
              />
              <Button type="submit" loading={pending}>
                Chercher
              </Button>
            </form>
            <ErrorText>{error}</ErrorText>
            {found && found.coming.length + found.past.length === 0 && (
              <p role="status" className="text-ink-muted text-sm">
                Rien trouvé, de six mois en arrière à un an en avant.
              </p>
            )}
            {found && group("À venir", found.coming)}
            {found && group("Passés", found.past)}
          </div>
        </Modal>
      )}
    </>
  );
}
