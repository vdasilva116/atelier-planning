"use client";

import { type FormEvent, useState } from "react";
import { ConfirmButton, Modal } from "@/components/modal";
import { Button, Chip, ErrorText, Field, Input, Textarea } from "@/components/ui";
import { formatDay } from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { deletePeriod, saveCycleDay, savePeriod } from "../actions";
import type { CycleDay, Period } from "../queries";
import { type Flow, FLOWS, type Symptom, SYMPTOMS } from "../rules";

/** Nouvelles règles (à partir d'un jour), ou modification de règles notées. */
export function PeriodForm({
  period,
  startDate,
  endDate,
  today,
  onClose,
}: {
  period?: Period;
  startDate: string;
  endDate?: string | null;
  today: string;
  onClose: () => void;
}) {
  const [start, setStart] = useState(startDate);
  const saving = useAction();
  const deleting = useAction();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    saving.run(() => savePeriod(period?.id ?? null, data), onClose);
  }
  return (
    <Modal title={period ? "Modifier les règles" : "Noter des règles"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Premier jour">
          <Input
            name="startDate"
            type="date"
            required
            max={today}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </Field>
        <Field label="Dernier jour" hint="Laisse vide si elles sont en cours.">
          <Input name="endDate" type="date" min={start} max={today} defaultValue={endDate ?? ""} />
        </Field>
        <ErrorText>{saving.error ?? deleting.error}</ErrorText>
        <Button type="submit" className="w-full" loading={saving.pending}>
          Enregistrer
        </Button>
        {period && (
          <div className="text-center">
            <ConfirmButton
              loading={deleting.pending}
              onConfirm={() => deleting.run(() => deletePeriod(period.id), onClose)}
            >
              Supprimer
            </ConfirmButton>
          </div>
        )}
      </form>
    </Modal>
  );
}

const flowKeys = Object.keys(FLOWS) as Flow[];
const symptomKeys = Object.keys(SYMPTOMS) as Symptom[];

/** Flux, symptômes et note d'un jour. */
export function DayForm({
  date,
  entry,
  onNewPeriod,
  onClose,
}: {
  date: string;
  entry?: CycleDay;
  /** Présent si aucune règle n'est notée ce jour-là. */
  onNewPeriod?: () => void;
  onClose: () => void;
}) {
  const [flow, setFlow] = useState<Flow | null>(entry?.flow ?? null);
  const [symptoms, setSymptoms] = useState<Symptom[]>(entry?.symptoms ?? []);
  const { pending, error, run } = useAction();
  const toggle = (s: Symptom) =>
    setSymptoms((list) => (list.includes(s) ? list.filter((x) => x !== s) : [...list, s]));
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const note = new FormData(e.currentTarget).get("note");
    run(() => saveCycleDay({ date, flow, symptoms, note }), onClose);
  }
  return (
    <Modal title={formatDay(date)} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        {onNewPeriod && (
          <Button type="button" variant="secondary" className="w-full" onClick={onNewPeriod}>
            Mes règles ont commencé ce jour
          </Button>
        )}
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Flux</legend>
          <div className="flex flex-wrap gap-2">
            {flowKeys.map((f) => (
              <Chip key={f} active={flow === f} onClick={() => setFlow(flow === f ? null : f)}>
                {FLOWS[f]}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Symptômes</legend>
          <div className="flex flex-wrap gap-2">
            {symptomKeys.map((s) => (
              <Chip key={s} active={symptoms.includes(s)} onClick={() => toggle(s)}>
                {SYMPTOMS[s]}
              </Chip>
            ))}
          </div>
        </fieldset>
        <Field label="Note (facultatif)">
          <Textarea name="note" rows={2} maxLength={500} defaultValue={entry?.note ?? ""} />
        </Field>
        <ErrorText>{error}</ErrorText>
        <Button type="submit" className="w-full" loading={pending}>
          Enregistrer
        </Button>
      </form>
    </Modal>
  );
}
