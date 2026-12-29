"use client";

import { useState } from "react";
import { cx } from "@/components/ui";

/** Affiche du film, ou une affiche simple avec son titre s'il n'y en a pas. */
export function Poster({
  title,
  year,
  posterPath,
  className,
}: {
  title: string;
  year: number | null;
  posterPath: string | null;
  className?: string;
}) {
  const [broken, setBroken] = useState<string>();
  const frame = cx("border-line aspect-2/3 overflow-hidden rounded-sm border", className);
  if (posterPath && broken !== posterPath) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- images de TMDB, déjà à la bonne taille
      <img
        // L'image a pu échouer avant que la page soit active.
        ref={(img) => {
          if (img?.complete && img.naturalWidth === 0) setBroken(posterPath);
        }}
        src={`https://image.tmdb.org/t/p/w342${posterPath}`}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBroken(posterPath)}
        className={cx(frame, "bg-surface-sunken object-cover")}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cx(
        frame,
        "bg-accent-soft flex flex-col justify-between p-2 text-left text-[11px] leading-tight",
      )}
    >
      <span className="font-display line-clamp-4 font-semibold break-words">{title}</span>
      <span className="text-ink-muted">{year}</span>
    </span>
  );
}
