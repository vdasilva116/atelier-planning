"use client";

import { type FormEvent, useState } from "react";
import { ConfirmButton } from "@/components/modal";
import { Button, Chip, ErrorText, Field, Input, Textarea } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { deleteBook, saveBook } from "../actions";
import type { Book } from "../queries";
import type { BookStatus } from "../schema";
import { type BookResult, STATUSES } from "../validation";

const statusKeys = Object.keys(STATUSES) as BookStatus[];

export function BookForm({
  slug,
  today,
  book,
  draft,
  status: initial = "to_read",
  onClose,
}: {
  slug: string;
  today: string;
  book?: Book;
  draft?: BookResult;
  status?: BookStatus;
  onClose: () => void;
}) {
  const source = book ?? draft;
  const [status, setStatus] = useState<BookStatus>(book?.status ?? initial);
  const [rating, setRating] = useState<number | null>(book?.rating ?? null);
  const saving = useAction();
  const deleting = useAction();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    saving.run(
      () =>
        saveBook(slug, book?.id ?? null, {
          ...data,
          isbn: source?.isbn ?? null,
          coverId: source?.coverId ?? null,
          bnfId: source?.bnfId ?? null,
          status,
          rating,
        }),
      onClose,
    );
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {statusKeys.map((s) => (
          <Chip key={s} active={status === s} onClick={() => setStatus(s)}>
            {{ reading: "En cours", to_read: "À lire", wish: "Souhaité", read: "Lu" }[s]}
          </Chip>
        ))}
      </div>
      <Field label="Titre">
        <Input name="title" required maxLength={300} defaultValue={source?.title} />
      </Field>
      <Field label="Auteur">
        <Input name="author" maxLength={200} defaultValue={source?.author ?? ""} />
      </Field>
      {status === "read" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Terminé le">
            <Input name="finishedOn" type="date" defaultValue={book?.finishedOn ?? today} />
          </Field>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Ma note</legend>
            <div className="flex h-11 items-center">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} sur 5`}
                  aria-pressed={rating === n}
                  // Toucher la même étoile retire la note.
                  onClick={() => setRating(rating === n ? null : n)}
                  className="text-accent size-9 text-2xl leading-none"
                >
                  {rating && n <= rating ? "★" : "☆"}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}
      <Field label="Notes (facultatif)">
        <Textarea name="note" rows={3} maxLength={2000} defaultValue={book?.note ?? ""} />
      </Field>
      <ErrorText>{saving.error ?? deleting.error}</ErrorText>
      <Button type="submit" className="w-full" loading={saving.pending}>
        Enregistrer
      </Button>
      {book && (
        <div className="text-center">
          <ConfirmButton
            loading={deleting.pending}
            onConfirm={() => deleting.run(() => deleteBook(slug, book.id), onClose)}
          >
            Supprimer
          </ConfirmButton>
        </div>
      )}
    </form>
  );
}
