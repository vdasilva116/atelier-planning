"use client";

import { type FormEvent, useState } from "react";
import { Icon } from "@/components/icons";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, CheckRow, ErrorText, Field, Input, Select, Textarea } from "@/components/ui";
import { addDays, formatDay, toMinutes } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { deleteEvent, saveEvent } from "../actions";
import { type Occurrence, timeLabel } from "../occurrences";
import type { CalendarInfo } from "../queries";
import { RECURRENCES } from "../validation";

const pad = (n: number) => String(n).padStart(2, "0");
const plusOneHour = (time: string) => {
  const m = Math.min(toMinutes(time) + 60, 1439);
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};

export type Draft = { date: string; time: string };

export function EventDialog({
  slug,
  isOwner,
  calendars,
  occurrence,
  draft,
  onClose,
}: {
  slug: string;
  isOwner: boolean;
  calendars: CalendarInfo[];
  occurrence?: Occurrence;
  draft?: Draft;
  onClose: () => void;
}) {
  const series = occurrence?.series ?? null;
  const [allDay, setAllDay] = useState(series ? series.startTime === null : false);
  const [recurrence, setRecurrence] = useState<string>(series?.recurrence ?? "none");
  const [startDate, setStartDate] = useState(series?.startDate ?? draft?.date ?? "");
  const [endDate, setEndDate] = useState(series?.endDate ?? draft?.date ?? "");
  const [startTime, setStartTime] = useState(series?.startTime ?? draft?.time ?? "09:00");
  const [endTime, setEndTime] = useState(
    series?.endTime ?? plusOneHour(series?.startTime ?? draft?.time ?? "09:00"),
  );
  const saving = useAction();
  const deleting = useAction();
  const local = calendars.filter((c) => c.kind === "local");

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const input = {
      title: form.get("title"),
      calendarId: form.get("calendarId"),
      allDay,
      startDate,
      startTime,
      endDate,
      endTime,
      recurrence,
      until: form.get("until"),
      location: form.get("location"),
      notes: form.get("notes"),
      isPrivate: form.get("isPrivate") === "on",
    };
    saving.run(() => saveEvent(slug, series?.id ?? null, input), onClose);
  }
  const remove = (onlyDate: string | null) =>
    series && deleting.run(() => deleteEvent(slug, series.id, onlyDate), onClose);

  return (
    <Modal title={series ? "Modifier l’événement" : "Nouvel événement"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Titre">
          <Input
            name="title"
            defaultValue={occurrence?.title}
            required
            maxLength={200}
            autoFocus={!series}
          />
        </Field>
        <CheckRow
          label="Toute la journée"
          checked={allDay}
          onChange={(e) => setAllDay(e.target.checked)}
        />
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <Field label={series && recurrence !== "none" ? "Première date" : "Début"}>
            <Input
              type="date"
              required
              value={startDate}
              onChange={(e) => {
                const next = e.target.value;
                setStartDate(next);
                if (next > endDate) setEndDate(next);
              }}
            />
          </Field>
          {!allDay && (
            <Field label="Heure">
              <Input
                type="time"
                required
                value={startTime}
                onChange={(e) => {
                  const next = e.target.value;
                  setStartTime(next);
                  if (next && startDate === endDate && next >= endTime) {
                    setEndTime(plusOneHour(next));
                  }
                }}
              />
            </Field>
          )}
          <Field label="Fin" className="col-start-1">
            <Input
              type="date"
              required
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </Field>
          {!allDay && (
            <Field label="Heure">
              <Input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </Field>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Répétition">
            <Select value={recurrence} onChange={(e) => setRecurrence(e.target.value)}>
              {Object.entries(RECURRENCES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          {recurrence !== "none" && (
            <Field label="Jusqu’au (facultatif)">
              <Input name="until" type="date" min={startDate} defaultValue={series?.until ?? ""} />
            </Field>
          )}
        </div>
        {local.length > 0 && (
          <Field label="Agenda">
            <Select name="calendarId" defaultValue={occurrence?.calendarId ?? ""}>
              <option value="">Agenda principal</option>
              {local.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Lieu">
          <Input name="location" defaultValue={occurrence?.location ?? ""} maxLength={200} />
        </Field>
        <Field label="Notes">
          <Textarea name="notes" rows={3} defaultValue={occurrence?.notes ?? ""} maxLength={2000} />
        </Field>
        {isOwner && (
          <CheckRow
            name="isPrivate"
            label="Privé"
            hint="Les autres verront seulement « Occupé »."
            defaultChecked={occurrence?.isPrivate}
          />
        )}
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        {series && (
          <div className="flex flex-wrap justify-center gap-2">
            {series.recurrence !== "none" && occurrence && (
              <ConfirmButton
                loading={deleting.pending}
                onConfirm={() => remove(occurrence.startDate)}
              >
                Supprimer cette date
              </ConfirmButton>
            )}
            <ConfirmButton loading={deleting.pending} onConfirm={() => remove(null)}>
              {series.recurrence === "none" ? "Supprimer" : "Supprimer toute la série"}
            </ConfirmButton>
          </div>
        )}
      </form>
    </Modal>
  );
}

/** Lecture seule : agenda iCal, planner en lecture, ou créneau « Occupé ». */
export function EventDetails({
  occurrence: o,
  calendarName,
  onClose,
}: {
  occurrence: Occurrence;
  calendarName: string;
  onClose: () => void;
}) {
  const sameDay =
    o.startDate === o.endDate || (o.endTime === "00:00" && o.endDate === addDays(o.startDate, 1));
  return (
    <Modal title={o.title} onClose={onClose}>
      <div className="space-y-3 text-sm">
        <p className="font-semibold">
          {sameDay ? (
            <>
              <span className="first-letter:uppercase">{formatDay(o.startDate)}</span> ·{" "}
              {timeLabel(o, o.startDate)}
            </>
          ) : (
            <>
              Du {formatDay(o.startDate)} {o.startTime} au {formatDay(o.endDate)} {o.endTime}
            </>
          )}
        </p>
        {o.location && <p>📍 {o.location}</p>}
        {o.notes && <p className="text-ink-muted break-words whitespace-pre-line">{o.notes}</p>}
        <p className="text-ink-muted flex items-center gap-2 text-xs">
          {o.busy ? (
            <>
              <Icon name="lock" className="size-4" /> Événement privé
              {o.person && ` · ${o.person}`}
            </>
          ) : (
            calendarName
          )}
        </p>
      </div>
    </Modal>
  );
}
