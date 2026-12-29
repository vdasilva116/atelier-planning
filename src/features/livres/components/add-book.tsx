"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { Button, ErrorText, Input } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { searchBooks } from "../actions";
import { parseIsbn } from "../isbn";
import type { Book } from "../queries";
import type { BookStatus } from "../schema";
import { type BookResult, STATUSES } from "../validation";
import { BarcodeScanner } from "./barcode-scanner";
import { BookForm } from "./book-form";
import { Cover } from "./cover";

/** Étape 1 : scanner ou chercher. Étape 2 : ranger le livre. */
export function AddBook({
  slug,
  today,
  books,
  status,
  onClose,
}: {
  slug: string;
  today: string;
  books: Book[];
  status: BookStatus;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [scanning, setScanning] = useState(false);
  const [results, setResults] = useState<BookResult[]>();
  const [chosen, setChosen] = useState<BookResult>();
  const { pending, error, run } = useAction();
  const typedIsbn = parseIsbn(text);
  const owned = chosen?.isbn ? books.find((b) => b.isbn === chosen.isbn) : undefined;

  function search(query: string) {
    setText(query);
    setResults(undefined);
    run(async () => {
      const result = await searchBooks(query);
      // Un code-barres désigne un seul livre : on passe directement à la suite.
      if (parseIsbn(query) && result.books?.length === 1) setChosen(result.books[0]);
      else setResults(result.books);
      return result;
    });
  }

  if (scanning) {
    return (
      <Modal title="Scanner un livre" onClose={onClose}>
        <BarcodeScanner
          onFound={(isbn) => {
            setScanning(false);
            search(isbn);
          }}
          onCancel={() => setScanning(false)}
        />
      </Modal>
    );
  }
  return (
    <Modal title="Ajouter un livre" onClose={onClose}>
      {chosen ? (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Cover {...chosen} className="w-16 shrink-0" />
            {owned && (
              <p className="bg-accent-soft rounded-md px-4 py-3 text-sm">
                Déjà dans la bibliothèque, rangé dans « {STATUSES[owned.status]} ».
              </p>
            )}
          </div>
          <BookForm slug={slug} today={today} draft={chosen} status={status} onClose={onClose} />
        </div>
      ) : (
        <div className="space-y-4">
          <Button
            type="button"
            className="w-full"
            disabled={pending}
            onClick={() => setScanning(true)}
          >
            <Icon name="barcode" /> Scanner le code-barres
          </Button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!pending) search(text);
            }}
            className="flex gap-2"
          >
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Titre, auteur ou ISBN"
              aria-label="Titre, auteur ou ISBN"
              enterKeyHint="search"
              maxLength={200}
              required
            />
            <Button type="submit" variant="secondary" loading={pending}>
              Chercher
            </Button>
          </form>
          <p role="status" className="text-ink-muted text-sm empty:hidden">
            {pending && "Recherche dans le catalogue de la BnF, quelques secondes…"}
            {!pending &&
              results?.length === 0 &&
              (typedIsbn
                ? "Livre introuvable avec ce code-barres. Tu peux le remplir à la main."
                : "Aucun livre en français trouvé.")}
          </p>
          <ErrorText>{error}</ErrorText>
          {results && results.length > 0 && (
            <ul className="space-y-1">
              {results.map((r, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => setChosen(r)}
                    className="hover:bg-surface-sunken flex w-full items-center gap-3 rounded-md p-2 text-left"
                  >
                    <Cover {...r} className="w-11 shrink-0 p-0.5! text-[6px]!" />
                    <span className="min-w-0 text-sm">
                      <span className="line-clamp-2 font-semibold break-words">{r.title}</span>
                      <span className="text-ink-muted">{r.author}</span>
                    </span>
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
                title: typedIsbn ? "" : text,
                author: null,
                isbn: typedIsbn,
                coverId: null,
                bnfId: null,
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
