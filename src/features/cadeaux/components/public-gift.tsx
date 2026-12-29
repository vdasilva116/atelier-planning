"use client";

import { type FormEvent, useState, useSyncExternalStore } from "react";
import { ConfirmButton } from "@/components/modal";
import { Button, cx, ErrorText, Input } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { cancelGift, reserveGift } from "../actions";
import type { Gift } from "../queries";
import { GiftInfo } from "./gift-info";

/** La clé d'annulation reste dans ce navigateur : pas besoin de compte. */
const storageKey = (giftId: string) => `cadeau-${giftId}`;
const EVENT = "cadeau-reserve";
function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}

export function PublicGift({
  token,
  gift,
  isOwner,
}: {
  token: string;
  gift: Gift;
  isOwner: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const { pending, error, run } = useAction();
  const key = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(storageKey(gift.id)),
    () => null,
  );

  function reserve(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("name"));
    run(
      async () => {
        const result = await reserveGift(token, gift.id, name);
        if (result.key) {
          localStorage.setItem(storageKey(gift.id), result.key);
          window.dispatchEvent(new Event(EVENT));
        }
        return result;
      },
      () => setAsking(false),
    );
  }
  function cancel(savedKey: string) {
    run(
      () => cancelGift(token, gift.id, savedKey),
      () => {
        localStorage.removeItem(storageKey(gift.id));
        window.dispatchEvent(new Event(EVENT));
      },
    );
  }

  return (
    <li className="border-line bg-surface-raised space-y-3 rounded-md border px-4 py-4">
      <div className={cx("flex flex-wrap items-start justify-between gap-3")}>
        <GiftInfo gift={gift} />
        {!isOwner && !gift.reservedBy && !asking && (
          <Button type="button" onClick={() => setAsking(true)}>
            Je l’offre
          </Button>
        )}
        {gift.reservedBy && (
          <span className="text-ink-muted text-sm">
            {key ? "Tu l’offres" : `Réservé par ${gift.reservedBy}`}
          </span>
        )}
      </div>
      {gift.reservedBy && key && (
        <ConfirmButton className="-ml-5" loading={pending} onConfirm={() => cancel(key)}>
          Annuler ma réservation
        </ConfirmButton>
      )}
      {asking && !gift.reservedBy && (
        <form onSubmit={reserve} className="flex gap-2">
          <Input
            name="name"
            required
            maxLength={40}
            placeholder="Ton prénom"
            aria-label="Ton prénom"
            autoFocus
          />
          <Button type="submit" loading={pending}>
            Réserver
          </Button>
        </form>
      )}
      <ErrorText>{error}</ErrorText>
    </li>
  );
}
