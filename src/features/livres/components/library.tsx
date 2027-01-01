"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { SearchInput } from "@/components/search-input";
import { Button, Chip } from "@/components/ui";
import { ShareCollection } from "@/features/collections/components/share-collection";
import { matches } from "@/lib/search";
import type { Book } from "../queries";
import type { BookStatus } from "../schema";
import { STATUSES } from "../validation";
import { AddBook } from "./add-book";
import { BookForm } from "./book-form";
import { Cover } from "./cover";

const statusKeys = Object.keys(STATUSES) as BookStatus[];

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

export function Library({
  slug,
  books,
  today,
  canEdit,
  isOwner,
  sharePath,
}: {
  slug: string;
  books: Book[];
  today: string;
  canEdit: boolean;
  isOwner: boolean;
  sharePath: string | null;
}) {
  const [filter, setFilter] = useState<BookStatus | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Book | "new" | null>(null);
  const found = books.filter((b) => matches(query, b.title, b.author));
  const shown = statusKeys
    .filter((s) => !filter || s === filter)
    .map((s) => ({ status: s, list: found.filter((b) => b.status === s) }))
    .filter((g) => g.list.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Bibliothèque</h1>
        <div className="flex gap-2">
          {isOwner && <ShareCollection kind="livres" path={sharePath} />}
          {canEdit && (
            <Button type="button" onClick={() => setOpen("new")}>
              <Icon name="plus" className="size-4" /> Livre
            </Button>
          )}
        </div>
      </div>
      {books.length > 0 && (
        <SearchInput value={query} onChange={setQuery} label="Titre ou auteur" />
      )}
      {books.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Chip active={!filter} onClick={() => setFilter(null)}>
            Tous
          </Chip>
          {statusKeys.map((s) => (
            <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>
              {STATUSES[s]} <span>{found.filter((b) => b.status === s).length}</span>
            </Chip>
          ))}
        </div>
      )}
      {shown.length === 0 && (
        <p className="text-ink-muted text-sm">
          {query.trim() && found.length === 0
            ? `Aucun livre ne correspond à « ${query.trim()} ».`
            : books.length
              ? "Aucun livre ici."
              : "La bibliothèque est vide pour l’instant."}
        </p>
      )}
      {shown.map(({ status, list }) => (
        <section key={status} className="space-y-3">
          <h2 className="text-xl font-semibold">{STATUSES[status]}</h2>
          <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-7">
            {list.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => setOpen(b)}
                  className="group block w-full text-left"
                >
                  <Cover
                    title={b.title}
                    author={b.author}
                    isbn={b.isbn}
                    coverId={b.coverId}
                    bnfId={b.bnfId}
                    className="shadow-soft group-hover:border-accent w-full transition"
                  />
                  <span className="mt-2 line-clamp-2 block text-sm font-semibold break-words">
                    {b.title}
                  </span>
                  <span className="text-ink-muted line-clamp-1 block text-xs">{b.author}</span>
                  {b.rating && (
                    <span className="text-accent block text-xs">
                      <span className="sr-only">{b.rating} sur 5</span>
                      <span aria-hidden="true">{stars(b.rating)}</span>
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {open === "new" && (
        <AddBook
          slug={slug}
          today={today}
          books={books}
          status={filter ?? "to_read"}
          onClose={() => setOpen(null)}
        />
      )}
      {open && open !== "new" && (
        <Modal title={open.title} onClose={() => setOpen(null)}>
          {canEdit ? (
            <BookForm slug={slug} today={today} book={open} onClose={() => setOpen(null)} />
          ) : (
            <div className="space-y-2 text-sm">
              <p>{open.author}</p>
              <p className="text-ink-muted">
                {STATUSES[open.status]}
                {open.rating && ` · ${open.rating}/5`}
              </p>
              {open.note && <p className="break-words whitespace-pre-line">{open.note}</p>}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
