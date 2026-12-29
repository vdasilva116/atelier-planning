"use client";

import { type FormEvent, useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, Card, chipClass, ErrorText, Field, Input, Textarea } from "@/components/ui";
import { formatKey } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { deleteGift, deleteList, saveGift, saveList, shareList } from "../actions";
import type { Gift, GiftList } from "../queries";
import { GiftInfo } from "./gift-info";

export function GiftLists({
  slug,
  lists,
  canEdit,
  isOwner,
}: {
  slug: string;
  lists: GiftList[];
  canEdit: boolean;
  isOwner: boolean;
}) {
  const [creating, setCreating] = useState(false);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Listes de cadeaux</h1>
          {isOwner && (
            <p className="text-ink-muted mt-1 max-w-xl text-sm">
              Partage une liste par lien : tes proches réservent un cadeau sans créer de compte, et
              tu ne vois pas qui offre quoi.
            </p>
          )}
        </div>
        {canEdit && (
          <Button type="button" onClick={() => setCreating(true)}>
            <Icon name="plus" className="size-4" /> Liste
          </Button>
        )}
      </div>
      {lists.length === 0 && <p className="text-ink-muted text-sm">Aucune liste pour l’instant.</p>}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
        {lists.map((l) => (
          <ListCard key={l.id} slug={slug} list={l} canEdit={canEdit} isOwner={isOwner} />
        ))}
      </div>
      {creating && <ListForm slug={slug} onClose={() => setCreating(false)} />}
    </div>
  );
}

function ListCard({
  slug,
  list,
  canEdit,
  isOwner,
}: {
  slug: string;
  list: GiftList;
  canEdit: boolean;
  isOwner: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [gift, setGift] = useState<Gift | "new" | null>(null);
  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold break-words">{list.title}</h2>
          {list.date && (
            <p className="text-ink-muted text-xs">
              Pour le {formatKey(list.date, { day: "numeric", month: "long", year: "numeric" })}
            </p>
          )}
        </div>
        {canEdit && (
          <Button
            type="button"
            variant="ghost"
            className="h-9! px-3!"
            onClick={() => setEditing(true)}
          >
            Modifier
          </Button>
        )}
      </div>
      {list.items.length === 0 ? (
        <p className="text-ink-muted text-sm">La liste est vide.</p>
      ) : (
        <ul className="divide-line divide-y">
          {list.items.map((g) => (
            <li key={g.id} className="flex items-start gap-3 py-3">
              <GiftInfo gift={g} />
              {g.reservedBy && (
                <span className="text-ink-muted shrink-0 text-xs">Réservé par {g.reservedBy}</span>
              )}
              {canEdit && (
                <button
                  type="button"
                  aria-label={`Modifier ${g.title}`}
                  onClick={() => setGift(g)}
                  className="text-ink-muted hover:text-ink shrink-0 px-1"
                >
                  •••
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <Button type="button" variant="secondary" onClick={() => setGift("new")}>
          <Icon name="plus" className="size-4" /> Cadeau
        </Button>
      )}
      {isOwner && <ShareLink list={list} />}
      {!isOwner && list.token && (
        <a href={`/liste/${list.token}`} className={chipClass(true)}>
          Réserver un cadeau
        </a>
      )}
      {editing && <ListForm slug={slug} list={list} onClose={() => setEditing(false)} />}
      {gift && (
        <GiftForm
          slug={slug}
          listId={list.id}
          gift={gift === "new" ? undefined : gift}
          onClose={() => setGift(null)}
        />
      )}
    </Card>
  );
}

function ShareLink({ list }: { list: GiftList }) {
  const [copied, setCopied] = useState(false);
  const { pending, error, run } = useAction();

  async function send() {
    const url = `${window.location.origin}/liste/${list.token}`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title: list.title, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => {},
    );
  }
  return (
    <div className="border-line border-t pt-4">
      {list.token ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={send}>
            {copied ? "Lien copié ✓" : "Envoyer le lien"}
          </Button>
          <a
            href={`/liste/${list.token}`}
            className="text-accent px-2 text-sm font-semibold"
            target="_blank"
            rel="noreferrer"
          >
            Voir la page
          </a>
          <ConfirmButton
            loading={pending}
            confirm="Le lien ne marchera plus. Couper ?"
            onConfirm={() => run(() => shareList(list.id, false))}
          >
            Couper le lien
          </ConfirmButton>
        </div>
      ) : (
        <Button
          type="button"
          loading={pending}
          onClick={() => {
            setCopied(false);
            run(() => shareList(list.id, true));
          }}
        >
          Créer un lien à envoyer
        </Button>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

function ListForm({ slug, list, onClose }: { slug: string; list?: GiftList; onClose: () => void }) {
  const saving = useAction();
  const deleting = useAction();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    saving.run(() => saveList(slug, list?.id ?? null, data), onClose);
  }
  return (
    <Modal title={list ? "Modifier la liste" : "Nouvelle liste"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nom">
          <Input
            name="title"
            required
            maxLength={80}
            defaultValue={list?.title}
            placeholder="Noël, anniversaire…"
            autoFocus={!list}
          />
        </Field>
        <Field label="Date (facultatif)">
          <Input name="date" type="date" defaultValue={list?.date ?? ""} />
        </Field>
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        {list && (
          <div className="text-center">
            <ConfirmButton
              loading={deleting.pending}
              confirm="Supprimer la liste et ses cadeaux ?"
              onConfirm={() => deleting.run(() => deleteList(slug, list.id), onClose)}
            >
              Supprimer la liste
            </ConfirmButton>
          </div>
        )}
      </form>
    </Modal>
  );
}

function GiftForm({
  slug,
  listId,
  gift,
  onClose,
}: {
  slug: string;
  listId: string;
  gift?: Gift;
  onClose: () => void;
}) {
  const saving = useAction();
  const deleting = useAction();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    saving.run(() => saveGift(slug, listId, gift?.id ?? null, data), onClose);
  }
  return (
    <Modal title={gift ? "Modifier le cadeau" : "Nouveau cadeau"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
          <Field label="Cadeau">
            <Input
              name="title"
              required
              maxLength={200}
              defaultValue={gift?.title}
              autoFocus={!gift}
            />
          </Field>
          <Field label="Prix (€)">
            <Input
              name="priceCents"
              inputMode="decimal"
              autoComplete="off"
              defaultValue={gift?.priceCents ? String(gift.priceCents / 100).replace(".", ",") : ""}
            />
          </Field>
        </div>
        <Field label="Lien (facultatif)">
          <Input
            name="url"
            inputMode="url"
            autoCapitalize="none"
            autoComplete="off"
            maxLength={2000}
            defaultValue={gift?.url ?? ""}
            placeholder="https://…"
          />
        </Field>
        <Field label="Précisions (facultatif)">
          <Textarea
            name="note"
            rows={2}
            maxLength={500}
            defaultValue={gift?.note ?? ""}
            placeholder="Taille M, en bleu"
          />
        </Field>
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        {gift && (
          <div className="text-center">
            <ConfirmButton
              loading={deleting.pending}
              onConfirm={() => deleting.run(() => deleteGift(slug, gift.id), onClose)}
            >
              Supprimer
            </ConfirmButton>
          </div>
        )}
      </form>
    </Modal>
  );
}
