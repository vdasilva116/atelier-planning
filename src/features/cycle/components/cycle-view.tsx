"use client";

import { type CSSProperties, useState } from "react";
import { Icon } from "@/components/icons";
import { PeriodNav } from "@/components/period-nav";
import { Button, Card, CheckRow, cx, ErrorText } from "@/components/ui";
import {
  addMonths,
  diffDays,
  formatDay,
  formatKey,
  formatMonth,
  monthGrid,
  monthOf,
} from "@/lib/dates";
import { useAction } from "@/lib/use-action";
import { savePeriod, shareCycle } from "../actions";
import type { CycleDay, Period } from "../queries";
import { cycleLength, type DayKind, dayKind, getCycle, plural } from "../rules";
import { DayForm, PeriodForm } from "./cycle-forms";
import { CycleStatus } from "./cycle-status";

const KINDS: Record<DayKind, { label: string; className: string }> = {
  period: { label: "Règles", className: "bg-(--tint) text-surface-raised font-semibold" },
  predicted: { label: "Règles prévues", className: "border-2 border-dashed border-(--tint)" },
  fertile: { label: "Période fertile estimée", className: "bg-(--fertile)" },
};
const colors = {
  "--tint": "var(--cal-terre)",
  "--fertile": "color-mix(in oklab, var(--cal-sauge) 35%, var(--surface-raised))",
} as CSSProperties;

type Open =
  { kind: "day"; date: string } | { kind: "new"; date: string } | { kind: "edit"; period: Period };

export function CycleView({
  slug,
  month,
  today,
  periods,
  days,
  isOwner,
  shared,
}: {
  slug: string;
  month: string;
  today: string;
  periods: Period[];
  days: CycleDay[];
  isOwner: boolean;
  shared: boolean;
}) {
  const [open, setOpen] = useState<Open | null>(null);
  const ending = useAction();
  const cycle = getCycle(periods, today);
  const { current, lengths } = cycle;
  const close = () => setOpen(null);
  const href = (m: string) => `/planner/${slug}/cycle?mois=${m}`;
  const last = periods.at(-1);
  const running = last && !last.endDate && current?.ongoing ? last : null;
  const entries = new Map(days.map((d) => [d.date, d]));
  const date = (key: string) => formatKey(key, { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-6" style={colors}>
      <h1 className="text-3xl font-semibold">Cycle</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
        <div className="contents lg:block lg:space-y-6">
          <Card className="space-y-5">
            <CycleStatus cycle={cycle} today={today} />
            {isOwner &&
              (running ? (
                <Button
                  type="button"
                  className="w-full"
                  loading={ending.pending}
                  onClick={() =>
                    ending.run(() =>
                      savePeriod(running.id, { startDate: running.startDate, endDate: today }),
                    )
                  }
                >
                  Dernier jour aujourd’hui
                </Button>
              ) : (
                !current?.ongoing && (
                  <Button
                    type="button"
                    className="w-full"
                    onClick={() => setOpen({ kind: "new", date: today })}
                  >
                    Mes règles ont commencé
                  </Button>
                )
              ))}
            <ErrorText>{ending.error}</ErrorText>
            {current && (
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-ink-muted text-xs">Cycle moyen</dt>
                  <dd className="font-semibold">
                    {lengths.length ? `${cycle.cycleDays} jours` : "Pas encore connu"}
                  </dd>
                  {lengths.length > 1 && (
                    <dd className="text-ink-muted text-xs">
                      de {Math.min(...lengths)} à {Math.max(...lengths)} jours
                    </dd>
                  )}
                </div>
                <div>
                  <dt className="text-ink-muted text-xs">Règles</dt>
                  <dd className="font-semibold">{plural(cycle.periodDays)} environ</dd>
                </div>
              </dl>
            )}
            <p className="text-ink-muted text-xs">
              {current && !lengths.length && "Estimé sur un cycle de 28 jours pour l’instant. "}
              Ces dates sont des estimations : elles ne servent ni de contraception ni d’avis
              médical.
            </p>
          </Card>
          {isOwner && (
            <div className="max-lg:order-1">
              <ShareRow shared={shared} />
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card className="space-y-4 max-sm:p-4">
            <div className="flex justify-center">
              <PeriodNav
                title={formatMonth(month)}
                previous={href(addMonths(month, -1))}
                next={href(addMonths(month, 1))}
              />
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {monthGrid(month).map((d, i) => {
                const kind = dayKind(d, periods, cycle, today);
                const entry = entries.get(d);
                return (
                  <div key={d}>
                    {i < 7 && (
                      <span className="text-ink-muted mb-2 block text-xs">
                        {formatKey(d, { weekday: "short" })}
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={!isOwner || d > today}
                      onClick={() => setOpen({ kind: "day", date: d })}
                      aria-label={[
                        formatDay(d),
                        d === today && "aujourd’hui",
                        kind && KINDS[kind].label,
                        entry && "noté",
                      ]
                        .filter(Boolean)
                        .join(", ")}
                      className={cx(
                        "relative mx-auto flex size-10 items-center justify-center rounded-full text-sm tabular-nums sm:size-11",
                        kind && KINDS[kind].className,
                        monthOf(d) !== month && "opacity-40",
                        d === today &&
                          "ring-accent ring-offset-surface-raised ring-2 ring-offset-2",
                      )}
                    >
                      {Number(d.slice(8))}
                      {entry && (
                        <span className="absolute bottom-1 size-1 rounded-full bg-current" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
            <ul className="text-ink-muted flex flex-wrap gap-x-5 gap-y-2 text-xs">
              {Object.values(KINDS).map((k) => (
                <li key={k.label} className="flex items-center gap-2">
                  <span className={cx("size-4 rounded-full", k.className)} /> {k.label}
                </li>
              ))}
            </ul>
            {isOwner && (
              <p className="text-ink-muted text-xs">
                Touche un jour passé pour noter tes symptômes ou d’anciennes règles.
              </p>
            )}
          </Card>

          {periods.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">Historique</h2>
              <ul className="border-line bg-surface-raised divide-line divide-y overflow-hidden rounded-lg border">
                {periods
                  .map((p, i) => ({
                    ...p,
                    length: cycleLength(p.startDate, periods[i + 1]?.startDate),
                  }))
                  .reverse()
                  .slice(0, 12)
                  .map(({ length, ...p }) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        disabled={!isOwner}
                        onClick={() => setOpen({ kind: "edit", period: p })}
                        className="enabled:hover:bg-surface-sunken flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm"
                      >
                        <span>
                          <span className="block font-semibold">{date(p.startDate)}</span>
                          <span className="text-ink-muted block text-xs">
                            {p.endDate
                              ? `${plural(diffDays(p.startDate, p.endDate) + 1)} de règles`
                              : p.id === running?.id
                                ? "En cours"
                                : "Fin non notée"}
                          </span>
                        </span>
                        {length && (
                          <span className="text-ink-muted shrink-0 text-xs">
                            Cycle de {length} jours
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {open?.kind === "day" && (
        <DayForm
          date={open.date}
          entry={entries.get(open.date)}
          onNewPeriod={
            dayKind(open.date, periods, cycle, today) === "period"
              ? undefined
              : () => setOpen({ kind: "new", date: open.date })
          }
          onClose={close}
        />
      )}
      {open?.kind === "new" && (
        <PeriodForm key="new" startDate={open.date} today={today} onClose={close} />
      )}
      {open?.kind === "edit" && (
        <PeriodForm
          key={open.period.id}
          period={open.period}
          {...open.period}
          today={today}
          onClose={close}
        />
      )}
    </div>
  );
}

function ShareRow({ shared }: { shared: boolean }) {
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-2">
      <CheckRow
        label="Visible par mes proches"
        hint="Les personnes invitées sur ton planner verront tes dates et les estimations, sans pouvoir les modifier. Tes symptômes et tes notes restent toujours privés."
        checked={shared}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          run(() => shareCycle(next));
        }}
      />
      {!shared && (
        <p className="text-ink-muted flex items-center gap-1.5 text-xs">
          <Icon name="lock" className="size-3.5" /> Tu es la seule personne à voir cette page.
        </p>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
