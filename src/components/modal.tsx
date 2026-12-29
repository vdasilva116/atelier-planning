"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui";

/** Fenêtre au centre (collée en bas sur téléphone). S'affiche tant qu'elle est montée. */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    // Sinon le navigateur sélectionne la croix et l'entoure dès l'ouverture.
    dialog.focus();
  }, []);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={title}
      onCancel={(e) => {
        // « cancel » remonte aussi depuis un champ fichier : on ne ferme que pour Échap.
        if (e.target !== ref.current) return;
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="bg-surface text-ink border-line m-auto max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-lg border p-0 outline-none backdrop:bg-black/40 max-sm:mb-0 max-sm:max-w-none max-sm:rounded-b-none"
    >
      <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xl font-semibold break-words">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="hover:bg-surface-sunken text-ink-muted -mr-2 flex size-10 shrink-0 items-center justify-center rounded-md"
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Bouton de suppression : le premier clic demande confirmation, le second agit. */
export function ConfirmButton({
  children,
  confirm = "Confirmer ?",
  onConfirm,
  loading,
  className,
}: {
  children: ReactNode;
  confirm?: string;
  onConfirm: () => void;
  loading?: boolean;
  className?: string;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <Button
      type="button"
      variant="danger"
      loading={loading}
      className={className}
      onBlur={() => setAsking(false)}
      onClick={() => {
        if (asking) onConfirm();
        setAsking(!asking);
      }}
    >
      {asking ? confirm : children}
    </Button>
  );
}
