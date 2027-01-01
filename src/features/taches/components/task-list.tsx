"use client";

import { type FormEvent, useOptimistic, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icons";
import { ConfirmButton, Modal } from "@/components/modal";
import { SearchInput } from "@/components/search-input";
import { Badge, Button, CheckRow, cx, ErrorText, Field, Input } from "@/components/ui";
import { relativeDay } from "@/lib/dates";
import { matches } from "@/lib/search";
import { type ActionResult, useAction } from "@/lib/use-action";
import { clearDoneTasks, deleteTask, saveTask, toggleTask } from "../actions";
import type { TaskItem } from "../queries";

/** À partir de ce nombre de tâches, on propose une recherche. */
const LONG = 8;

export function TaskList({
  slug,
  tasks,
  today,
  canEdit,
  isOwner,
  compact = false,
}: {
  slug: string;
  tasks: TaskItem[];
  today: string;
  canEdit: boolean;
  isOwner: boolean;
  /** Version courte pour l'accueil : ajout et cases à cocher seulement. */
  compact?: boolean;
}) {
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string>();
  const [, start] = useTransition();
  // La case se coche tout de suite, sans attendre le serveur.
  const [list, setDone] = useOptimistic(tasks, (state, change: { id: string; done: boolean }) =>
    state.map((t) => (t.id === change.id ? { ...t, done: change.done } : t)),
  );
  const clearing = useAction();

  const toggle = (id: string, done: boolean) =>
    start(async () => {
      setError(undefined);
      setDone({ id, done });
      const result: ActionResult = await toggleTask(slug, id, done).catch(() => ({
        error: "Impossible d’enregistrer. Vérifie ta connexion.",
      }));
      if (result.error) setError(result.error);
    });

  const row = (t: TaskItem) => (
    <li key={t.id} className="flex items-start gap-3 py-2.5">
      <input
        type="checkbox"
        checked={t.done}
        disabled={!canEdit}
        onChange={(e) => toggle(t.id, e.target.checked)}
        aria-label={t.title}
      />
      <button
        type="button"
        disabled={!canEdit || compact}
        onClick={() => setEditing(t)}
        className="min-w-0 flex-1 text-left text-sm enabled:cursor-pointer"
      >
        <span className={cx("break-words", t.done && "text-ink-muted line-through")}>
          {t.isPrivate && <Icon name="lock" className="mr-1 inline size-3.5 align-[-2px]" />}
          {t.title}
        </span>
        {t.from && <span className="text-ink-muted block text-xs">Ajoutée par {t.from}</span>}
      </button>
      {t.dueDate && !t.done && (
        <span
          className={cx(
            "shrink-0 text-xs",
            t.dueDate < today
              ? "text-danger font-semibold"
              : t.dueDate === today
                ? "text-accent font-semibold"
                : "text-ink-muted",
          )}
        >
          {relativeDay(t.dueDate, today)}
        </span>
      )}
    </li>
  );

  const searchable = !compact && tasks.length >= LONG;
  const found = searchable ? list.filter((t) => matches(query, t.title, t.from)) : list;
  const searching = searchable && query.trim() !== "";
  const todo = found.filter((t) => !t.done);
  const done = found.filter((t) => t.done);

  return (
    <div className="space-y-4">
      {canEdit && <QuickAdd slug={slug} compact={compact} isOwner={isOwner} />}
      {searchable && <SearchInput value={query} onChange={setQuery} label="Chercher une tâche" />}
      <ErrorText>{error}</ErrorText>
      {todo.length ? (
        <ul className="divide-line divide-y">{todo.map(row)}</ul>
      ) : (
        <p className="text-ink-muted text-sm">
          {searching ? "Aucune tâche à faire ne correspond." : "Rien à faire pour l’instant."}
        </p>
      )}
      {!compact && done.length > 0 && (
        <details open={searching || undefined}>
          <summary className="text-ink-muted cursor-pointer text-sm">
            Dernières terminées ({done.length})
          </summary>
          <ul className="divide-line mt-2 divide-y">{done.map(row)}</ul>
          {canEdit && !searching && (
            <ConfirmButton
              loading={clearing.pending}
              onConfirm={() => clearing.run(() => clearDoneTasks(slug))}
            >
              Vider cette liste
            </ConfirmButton>
          )}
        </details>
      )}
      {editing && (
        <EditTask slug={slug} task={editing} isOwner={isOwner} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

function QuickAdd({
  slug,
  compact,
  isOwner,
}: {
  slug: string;
  compact: boolean;
  isOwner: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const { pending, error, run } = useAction();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    run(
      () =>
        saveTask(slug, null, {
          title: data.get("title"),
          dueDate: data.get("dueDate"),
          isPrivate: data.get("isPrivate") === "on",
        }),
      () => form.current?.reset(),
    );
  }
  return (
    <form ref={form} onSubmit={submit} className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Input
          name="title"
          required
          maxLength={200}
          placeholder="Penser à…"
          aria-label="Nouvelle tâche"
          enterKeyHint="done"
          className="min-w-0 flex-1 basis-40"
        />
        {!compact && (
          <Input name="dueDate" type="date" aria-label="Pour le (facultatif)" className="w-40!" />
        )}
        <Button type="submit" loading={pending} aria-label="Ajouter" className="px-4">
          {!pending && <Icon name="plus" className="size-4" />}
          {!compact && <span className="max-sm:sr-only">Ajouter</span>}
        </Button>
      </div>
      {!compact && isOwner && (
        <label className="text-ink-muted flex w-fit cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" name="isPrivate" />
          Tâche privée, visible seulement par moi
        </label>
      )}
      <ErrorText>{error}</ErrorText>
    </form>
  );
}

function EditTask({
  slug,
  task,
  isOwner,
  onClose,
}: {
  slug: string;
  task: TaskItem;
  isOwner: boolean;
  onClose: () => void;
}) {
  const saving = useAction();
  const deleting = useAction();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    saving.run(
      () =>
        saveTask(slug, task.id, {
          title: data.get("title"),
          dueDate: data.get("dueDate"),
          isPrivate: data.get("isPrivate") === "on",
        }),
      onClose,
    );
  }
  return (
    <Modal title="Modifier la tâche" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Tâche">
          <Input name="title" required maxLength={200} defaultValue={task.title} />
        </Field>
        <Field label="Pour le (facultatif)">
          <Input name="dueDate" type="date" defaultValue={task.dueDate ?? ""} />
        </Field>
        {isOwner && (
          <CheckRow
            name="isPrivate"
            label="Privée"
            hint="Les autres ne la verront pas du tout."
            defaultChecked={task.isPrivate}
          />
        )}
        {task.from && <Badge>Ajoutée par {task.from}</Badge>}
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        <div className="text-center">
          <ConfirmButton
            loading={deleting.pending}
            onConfirm={() => deleting.run(() => deleteTask(slug, task.id), onClose)}
          >
            Supprimer
          </ConfirmButton>
        </div>
      </form>
    </Modal>
  );
}
