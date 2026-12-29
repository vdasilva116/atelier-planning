import type { Status } from "@/features/agenda/occurrences";

/** Pastille pleine = occupé, sauge = libre. */
export function StatusLine({ status }: { status: Status }) {
  return (
    <p className="flex items-center gap-2 text-sm font-semibold">
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-full"
        style={{ background: status.state === "busy" ? "var(--cal-terre)" : "var(--cal-sauge)" }}
      />
      <span className="min-w-0 break-words">{status.text}</span>
    </p>
  );
}
