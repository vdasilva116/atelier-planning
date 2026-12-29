import { formatCents } from "@/features/budget/money";
import type { Gift } from "../queries";

/** Nom, prix, note et lien d'un cadeau. */
export function GiftInfo({ gift: g }: { gift: Gift }) {
  return (
    <div className="min-w-0 flex-1 text-sm">
      <p className="font-semibold break-words">
        {g.title}
        {g.priceCents !== null && (
          <span className="text-ink-muted font-normal"> · {formatCents(g.priceCents)}</span>
        )}
      </p>
      {g.note && <p className="text-ink-muted break-words whitespace-pre-line">{g.note}</p>}
      {g.url && (
        <a
          href={g.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="text-accent break-all hover:underline"
        >
          {new URL(g.url).hostname.replace(/^www\./, "")} ↗
        </a>
      )}
    </div>
  );
}
