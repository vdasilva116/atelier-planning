"use client";

import { type FormEvent, useState } from "react";
import { Button, CheckRow, Chip, ErrorText, Field, Input } from "@/components/ui";
import { useAction } from "@/lib/use-action";
import { saveWorkout } from "../actions";
import type { Workout } from "../queries";
import { ACTIVITIES, DURATIONS } from "../validation";

export function WorkoutForm({
  slug,
  today,
  isOwner,
  workout,
  onDone,
}: {
  slug: string;
  today: string;
  isOwner: boolean;
  workout?: Workout;
  onDone?: () => void;
}) {
  const [activity, setActivity] = useState(workout?.activity ?? ACTIVITIES[0]);
  const [other, setOther] = useState(workout ? !ACTIVITIES.includes(workout.activity) : false);
  const [minutes, setMinutes] = useState(String(workout?.minutes ?? 30));
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useAction();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setSaved(false);
    run(
      () =>
        saveWorkout(slug, workout?.id ?? null, {
          activity,
          minutes,
          date: data.get("date"),
          note: data.get("note"),
          isPrivate: data.get("isPrivate") === "on",
        }),
      () => {
        if (!workout) form.reset();
        setSaved(true);
        onDone?.();
      },
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Activité</legend>
        <div className="flex flex-wrap gap-2">
          {ACTIVITIES.map((a) => (
            <Chip
              key={a}
              active={!other && activity === a}
              onClick={() => {
                setOther(false);
                setActivity(a);
              }}
            >
              {a}
            </Chip>
          ))}
          <Chip
            active={other}
            onClick={() => {
              setOther(true);
              setActivity("");
            }}
          >
            Autre
          </Chip>
          {other && (
            <Input
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              maxLength={40}
              required
              placeholder="Escalade, foot…"
              aria-label="Autre activité"
              className="w-44!"
              autoFocus={!workout}
            />
          )}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Durée (minutes)</legend>
        <div className="flex flex-wrap gap-2">
          {DURATIONS.map((d) => (
            <Chip key={d} active={minutes === String(d)} onClick={() => setMinutes(String(d))}>
              {d}
            </Chip>
          ))}
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            required
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            aria-label="Durée en minutes"
            className="h-10! w-24!"
          />
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <Field label="Date">
          <Input name="date" type="date" required defaultValue={workout?.date ?? today} />
        </Field>
        <Field label="Note (facultatif)">
          <Input
            name="note"
            maxLength={500}
            defaultValue={workout?.note ?? ""}
            placeholder="5 km, bonnes sensations"
          />
        </Field>
      </div>
      {isOwner && (
        <CheckRow
          name="isPrivate"
          label="Privée"
          hint="Les autres ne la verront pas du tout."
          defaultChecked={workout?.isPrivate}
        />
      )}
      <div className="flex items-center gap-4">
        <Button type="submit" loading={pending}>
          {workout ? "Enregistrer" : "Ajouter la séance"}
        </Button>
        <span role="status" className="text-ink-muted text-sm">
          {saved && !pending && !error && "Séance enregistrée ✓"}
        </span>
      </div>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}
