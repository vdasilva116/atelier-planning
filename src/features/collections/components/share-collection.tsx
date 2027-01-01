"use client";

import { useState } from "react";
import { Modal } from "@/components/modal";
import { ShareLink } from "@/components/share-link";
import { Button } from "@/components/ui";
import { shareCollection } from "../actions";
import type { CollectionKind } from "../schema";

const texts = {
  films: { title: "Mes films et séries", what: "tes films et séries, avec tes étoiles" },
  livres: { title: "Ma bibliothèque", what: "tes livres, avec tes étoiles" },
};

export function ShareCollection({ kind, path }: { kind: CollectionKind; path: string | null }) {
  const [open, setOpen] = useState(false);
  const { title, what } = texts[kind];
  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        Partager
      </Button>
      {open && (
        <Modal title="Partager ma liste" onClose={() => setOpen(false)}>
          <div className="space-y-4">
            <p className="text-ink-muted text-sm">
              Toute personne qui a le lien voit {what}, sans créer de compte. Tes avis et tes notes
              écrites restent privés.
            </p>
            <ShareLink
              title={title}
              path={path}
              onShare={(shared) => shareCollection(kind, shared)}
            />
          </div>
        </Modal>
      )}
    </>
  );
}
