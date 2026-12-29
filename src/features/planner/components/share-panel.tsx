"use client";

import { useState } from "react";
import { ConfirmButton } from "@/components/modal";
import { Button, Chip, ErrorText, Input, Select } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { createInvite, leavePlanner, removeGuest, revokeInvite, setGuestRole } from "../actions";
import type { ShareRole } from "../schema";

export const roleLabels: Record<ShareRole, string> = { read: "Lecture", edit: "Modification" };
const roleHints: Record<ShareRole, string> = {
  read: "La personne voit ton planner, sans rien pouvoir changer.",
  edit: "La personne peut aussi ajouter, modifier et supprimer.",
};

export function InviteForm() {
  const [role, setRole] = useState<ShareRole>("read");
  const [link, setLink] = useState<string>();
  const [copied, setCopied] = useState(false);
  const { pending, error, run } = useAction();

  async function share(url: string) {
    // Sur téléphone, on ouvre directement le menu de partage.
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title: "Mon planner", url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => {},
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(["read", "edit"] as const).map((r) => (
          <Chip
            key={r}
            active={role === r}
            onClick={() => {
              setRole(r);
              setLink(undefined);
            }}
          >
            {roleLabels[r]}
          </Chip>
        ))}
      </div>
      <p className="text-ink-muted text-sm">{roleHints[role]}</p>
      {link ? (
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              readOnly
              value={link}
              aria-label="Lien d’invitation"
              onFocus={(e) => e.target.select()}
            />
            <Button type="button" onClick={() => share(link)}>
              {copied ? "Copié ✓" : "Partager"}
            </Button>
          </div>
          <p className="text-ink-muted text-xs">
            Valable 7 jours, pour une seule personne. Envoie-le uniquement à elle : ce lien ne sera
            plus affiché ensuite.
          </p>
        </div>
      ) : (
        <Button
          type="button"
          loading={pending}
          onClick={() =>
            run(async () => {
              const result = await createInvite(role);
              if (result.path) {
                setCopied(false);
                setLink(window.location.origin + result.path);
              }
              return result;
            })
          }
        >
          Créer un lien d’invitation
        </Button>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

const rowClass =
  "border-line bg-surface-raised flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3";

export function GuestRow({
  guest,
}: {
  guest: { id: string; name: string; email: string; role: ShareRole };
}) {
  const { pending, error, run } = useAction();
  return (
    <li className={rowClass}>
      <div className="min-w-0">
        <p className="truncate font-semibold">{guest.name}</p>
        <p className="text-ink-muted truncate text-xs">{guest.email}</p>
        <ErrorText>{error}</ErrorText>
      </div>
      <div className="flex items-center gap-1">
        <Select
          key={guest.role}
          defaultValue={guest.role}
          disabled={pending}
          aria-label={`Rôle de ${guest.name}`}
          className="w-40"
          onChange={(e) => {
            const role = e.target.value;
            run(() => setGuestRole(guest.id, role));
          }}
        >
          <option value="read">{roleLabels.read}</option>
          <option value="edit">{roleLabels.edit}</option>
        </Select>
        <ConfirmButton loading={pending} onConfirm={() => run(() => removeGuest(guest.id))}>
          Retirer
        </ConfirmButton>
      </div>
    </li>
  );
}

export function InviteRow({
  invite,
}: {
  invite: { id: string; role: ShareRole; expires: string };
}) {
  const { pending, run } = useAction();
  return (
    <li className={rowClass}>
      <p className="text-sm">
        Lien en attente · {roleLabels[invite.role]}
        <span className="text-ink-muted block text-xs">Expire le {invite.expires}</span>
      </p>
      <Button
        type="button"
        variant="danger"
        loading={pending}
        onClick={() => run(() => revokeInvite(invite.id))}
      >
        Annuler
      </Button>
    </li>
  );
}

export function LeaveButton({ ownerId }: { ownerId: string }) {
  const { pending, run } = useAction();
  return (
    <ConfirmButton loading={pending} onConfirm={() => run(() => leavePlanner(ownerId))}>
      Ne plus suivre
    </ConfirmButton>
  );
}
