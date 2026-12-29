import type { CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { colorVar } from "../colors";
import { type Occurrence, timeLabel } from "../occurrences";

/** Liste des événements d'un jour. Sans onOpen, les lignes ne sont pas cliquables. */
export function EventList({
  day,
  occurrences,
  onOpen,
}: {
  day: string;
  occurrences: Occurrence[];
  onOpen?: (o: Occurrence) => void;
}) {
  return (
    <ul className="space-y-2">
      {occurrences.map((o) => {
        const content = (
          <>
            <span className="text-ink-muted w-24 shrink-0 text-xs tabular-nums">
              {timeLabel(o, day)}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold break-words">
                {o.isPrivate && !o.busy && (
                  <Icon name="lock" className="mr-1 inline size-3.5 align-[-2px]" />
                )}
                {o.title}
              </span>
              {o.location && (
                <span className="text-ink-muted block truncate text-xs">{o.location}</span>
              )}
            </span>
          </>
        );
        const className =
          "event-tint flex w-full items-baseline gap-3 rounded-sm px-3 py-2 text-left";
        const style = { "--tint": colorVar(o.color) } as CSSProperties;
        return (
          <li key={o.key}>
            {onOpen ? (
              <button type="button" className={className} style={style} onClick={() => onOpen(o)}>
                {content}
              </button>
            ) : (
              <div className={className} style={style}>
                {content}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
