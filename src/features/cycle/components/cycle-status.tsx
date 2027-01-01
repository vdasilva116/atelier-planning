import { Ring } from "@/components/ui";
import { type Cycle, cycleText } from "../rules";

/** Où en est le cycle, en une ligne et un anneau. */
export function CycleStatus({ cycle, today }: { cycle: Cycle; today: string }) {
  const { title, detail } = cycleText(cycle, today);
  const { current } = cycle;
  return (
    <div className="flex items-center gap-5">
      {current && !current.stale && (
        <Ring
          value={current.day}
          max={cycle.cycleDays}
          className="size-24"
          label={`Jour ${current.day} d’un cycle de ${cycle.cycleDays} jours environ`}
        >
          <span className="text-ink-muted text-[11px]">jour</span>
          <span className="font-display text-2xl leading-none font-semibold">{current.day}</span>
        </Ring>
      )}
      <div className="min-w-0">
        <p className="font-display text-xl font-semibold">{title}</p>
        {detail && <p className="text-ink-muted text-sm">{detail}</p>}
      </div>
    </div>
  );
}
