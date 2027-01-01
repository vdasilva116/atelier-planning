"use client";

import { type CSSProperties, type FormEvent, useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, CheckRow, Chip, ErrorText, Field, Input } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { addCalendar, deleteCalendar, syncNow, updateCalendar } from "../actions";
import { CALENDAR_COLORS, type CalendarColor, colorKeys, colorVar } from "../colors";
import type { CalendarInfo, Person } from "../queries";

export const MAIN = "principal";

/** Liste des agendas : on les affiche ou on les masque, comme dans Google Agenda. */
export function CalendarPanel({
  calendars,
  people,
  hidden,
  onToggle,
  isOwner,
}: {
  calendars: CalendarInfo[];
  people: Person[];
  hidden: Set<string>;
  onToggle: (id: string) => void;
  isOwner: boolean;
}) {
  const [editing, setEditing] = useState<CalendarInfo | "new" | null>(null);
  const rows = [
    { id: MAIN, name: "Agenda principal", color: "canard" as CalendarColor, info: null },
    ...calendars.map((c) => ({ id: c.id, name: c.name, color: c.color, info: c })),
    ...people.map((p) => ({ id: p.calendarId, name: p.name, color: p.color, info: null })),
  ];
  return (
    <section aria-label="Agendas" className="max-md:order-last">
      <ul className="flex flex-wrap items-center gap-2">
        {rows.map((c) => (
          <li
            key={c.id}
            className="border-line bg-surface-raised flex h-10 items-center rounded-md border text-sm"
          >
            <label className="flex h-full cursor-pointer items-center gap-2 px-3">
              <input
                type="checkbox"
                style={
                  {
                    "--check": colorVar(c.color),
                    "--check-ink": "var(--surface-raised)",
                  } as CSSProperties
                }
                checked={!hidden.has(c.id)}
                onChange={() => onToggle(c.id)}
              />
              <span className="max-w-40 truncate">{c.name}</span>
              {c.info?.isPrivate && <Icon name="lock" className="text-ink-muted size-3.5" />}
              {c.info?.lastError && (
                <span className="text-danger" title={c.info.lastError} aria-label="Erreur">
                  ⚠︎
                </span>
              )}
            </label>
            {isOwner && c.info && (
              <button
                type="button"
                className="text-ink-muted hover:text-ink border-line h-full border-l px-3"
                aria-label={`Régler l’agenda ${c.name}`}
                onClick={() => setEditing(c.info)}
              >
                •••
              </button>
            )}
          </li>
        ))}
        {isOwner && (
          <li>
            <button
              type="button"
              className="text-accent hover:bg-surface-sunken flex h-10 items-center gap-1 rounded-md px-3 text-sm font-semibold"
              onClick={() => setEditing("new")}
            >
              <Icon name="plus" className="size-4" /> Ajouter un agenda
            </button>
          </li>
        )}
      </ul>
      {editing === "new" && <AddCalendar onClose={() => setEditing(null)} />}
      {editing && editing !== "new" && (
        <EditCalendar calendar={editing} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

function ColorPicker({ defaultValue }: { defaultValue: CalendarColor }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Couleur</legend>
      <div className="flex gap-3">
        {colorKeys.map((c) => (
          <label key={c} title={CALENDAR_COLORS[c]} className="cursor-pointer">
            <input
              type="radio"
              name="color"
              value={c}
              defaultChecked={c === defaultValue}
              className="peer sr-only"
            />
            <span
              className="peer-checked:ring-ink peer-focus-visible:ring-accent ring-offset-surface block size-8 rounded-full ring-offset-2 peer-checked:ring-2 peer-focus-visible:ring-2"
              style={{ background: colorVar(c) }}
            />
            <span className="sr-only">{CALENDAR_COLORS[c]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const PrivateRow = ({ checked }: { checked?: boolean }) => (
  <CheckRow
    name="isPrivate"
    label="Agenda privé"
    hint="Les autres verront « Occupé » à la place de chaque événement."
    defaultChecked={checked}
  />
);

const kinds = [
  { value: "link", label: "Lien iCal" },
  { value: "file", label: "Fichier .ics" },
  { value: "local", label: "Agenda vide" },
] as const;

function AddCalendar({ onClose }: { onClose: () => void }) {
  const [kind, setKind] = useState<(typeof kinds)[number]["value"]>("link");
  const { pending, error, run } = useAction();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("kind", kind);
    run(() => addCalendar(form), onClose);
  }
  return (
    <Modal title="Ajouter un agenda" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {kinds.map((k) => (
            <Chip key={k.value} active={kind === k.value} onClick={() => setKind(k.value)}>
              {k.label}
            </Chip>
          ))}
        </div>
        {kind === "link" && (
          <Field
            label="Lien d’abonnement"
            hint="Il se met à jour tout seul. Google Agenda : Paramètres de l’agenda → Adresse secrète au format iCal. Le lien n’est jamais montré aux autres."
          >
            <Input
              name="url"
              required
              maxLength={2000}
              inputMode="url"
              autoCapitalize="none"
              autoComplete="off"
              placeholder="https://… ou webcal://…"
            />
          </Field>
        )}
        {kind === "file" && (
          <Field
            label="Fichier"
            hint="Si l’emploi du temps change, il faudra réimporter un fichier à jour. Choisis plutôt le lien si ton école en propose un."
          >
            <Input name="file" type="file" accept=".ics,text/calendar" required className="py-2" />
          </Field>
        )}
        <Field label="Nom">
          <Input name="name" required maxLength={60} placeholder="Cours" />
        </Field>
        <ColorPicker defaultValue="sauge" />
        <PrivateRow />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" className="w-full" loading={pending}>
          {pending && kind !== "local" ? "Import en cours…" : "Ajouter"}
        </Button>
      </form>
    </Modal>
  );
}

const syncFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

function EditCalendar({ calendar: c, onClose }: { calendar: CalendarInfo; onClose: () => void }) {
  const saving = useAction();
  const syncing = useAction();
  const deleting = useAction();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    saving.run(() => updateCalendar(c.id, form), onClose);
  }
  return (
    <Modal title={c.name} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {c.kind === "link" && (
          <div className="border-line bg-surface-raised flex items-center justify-between gap-3 rounded-md border px-4 py-2">
            <p className="text-sm">
              Lien iCal
              <span className="text-ink-muted block text-xs">
                {c.lastSyncedAt
                  ? `À jour le ${syncFormat.format(c.lastSyncedAt)}`
                  : "Pas encore synchronisé"}
              </span>
            </p>
            <Button
              type="button"
              variant="ghost"
              loading={syncing.pending}
              onClick={() => syncing.run(() => syncNow(c.id), onClose)}
            >
              Actualiser
            </Button>
          </div>
        )}
        <Field label="Nom">
          <Input name="name" required maxLength={60} defaultValue={c.name} />
        </Field>
        {c.kind === "file" && (
          <Field label="Remplacer par un nouveau fichier (facultatif)">
            <Input name="file" type="file" accept=".ics,text/calendar" className="py-2" />
          </Field>
        )}
        <ColorPicker defaultValue={c.color} />
        <PrivateRow checked={c.isPrivate} />
        <ErrorText>{saving.error ?? syncing.error ?? deleting.error ?? c.lastError}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        <div className="text-center">
          <ConfirmButton
            loading={deleting.pending}
            confirm="Supprimer l’agenda et ses événements ?"
            onConfirm={() => deleting.run(() => deleteCalendar(c.id), onClose)}
          >
            Supprimer cet agenda
          </ConfirmButton>
        </div>
      </form>
    </Modal>
  );
}
