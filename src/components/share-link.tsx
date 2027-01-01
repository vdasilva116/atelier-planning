"use client";

import { useState } from "react";
import { ConfirmButton } from "@/components/modal";
import { Button, ErrorText } from "@/components/ui";
import { type ActionResult, useAction } from "@/lib/use-action";

/** Créer, envoyer ou couper un lien public. */
export function ShareLink({
  title,
  path,
  onShare,
}: {
  title: string;
  /** Adresse de la page publique, ou null si elle n'est pas partagée. */
  path: string | null;
  onShare: (shared: boolean) => Promise<ActionResult>;
}) {
  const [copied, setCopied] = useState(false);
  const { pending, error, run } = useAction();

  async function send() {
    const url = window.location.origin + path;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => {},
    );
  }
  return (
    <div>
      {path ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={send}>
            {copied ? "Lien copié ✓" : "Envoyer le lien"}
          </Button>
          <a
            href={path}
            className="text-accent px-2 text-sm font-semibold"
            target="_blank"
            rel="noreferrer"
          >
            Voir la page
          </a>
          <ConfirmButton
            loading={pending}
            confirm="Le lien ne marchera plus. Couper ?"
            onConfirm={() => run(() => onShare(false))}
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
            run(() => onShare(true));
          }}
        >
          Créer un lien à envoyer
        </Button>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
