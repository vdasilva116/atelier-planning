import Link from "next/link";
import { Icon } from "@/components/icons";

const arrow =
  "border-line bg-surface-raised flex size-10 items-center justify-center rounded-md border";

/** « ← titre → » pour passer d'une semaine ou d'un mois à l'autre. */
export function PeriodNav({
  title,
  previous,
  next,
}: {
  title: string;
  previous: string;
  /** null = pas de suite (période en cours). */
  next: string | null;
}) {
  return (
    <div className="flex items-center gap-2">
      <Link href={previous} className={`${arrow} hover:bg-surface-sunken`} aria-label="Précédent">
        <Icon name="left" />
      </Link>
      <span className="min-w-36 text-center text-sm font-semibold first-letter:uppercase">
        {title}
      </span>
      {next ? (
        <Link href={next} className={`${arrow} hover:bg-surface-sunken`} aria-label="Suivant">
          <Icon name="right" />
        </Link>
      ) : (
        <span className={`${arrow} opacity-40`} aria-hidden="true">
          <Icon name="right" />
        </span>
      )}
    </div>
  );
}
