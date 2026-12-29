"use client";

import { Icon } from "@/components/icons";
import { cx } from "@/components/ui";
import { nextRating, ratingLabel, starText } from "../validation";

/** Cinq étoiles : une touche = entière, deux = demie, trois = rien. */
export function RatingInput({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <div className="flex h-11 items-center">
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.min(2, Math.max(0, (value ?? 0) - (n - 1) * 2)) * 50;
        return (
          <button
            key={n}
            type="button"
            aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
            onClick={() => onChange(nextRating(value, n))}
            className="text-accent relative size-10 text-3xl leading-10"
          >
            <span aria-hidden="true">☆</span>
            <span
              aria-hidden="true"
              className="absolute inset-0"
              style={{ clipPath: `inset(0 ${100 - fill}% 0 0)` }}
            >
              ★
            </span>
          </button>
        );
      })}
      <span className="sr-only" role="status">
        {value ? ratingLabel(value) : "Pas de note"}
      </span>
    </div>
  );
}

/** Note et coup de cœur, en lecture. */
export function RatingText({ rating, liked }: { rating: number | null; liked: boolean }) {
  if (!rating && !liked) return null;
  return (
    <span className="text-accent flex items-center gap-1.5 text-xs">
      {rating && (
        <span>
          <span className="sr-only">{ratingLabel(rating)}</span>
          <span aria-hidden="true">{starText(rating)}</span>
        </span>
      )}
      {liked && <Heart />}
    </span>
  );
}

export function Heart({
  filled = true,
  className = "size-3.5",
}: {
  filled?: boolean;
  className?: string;
}) {
  return (
    <>
      <span className="sr-only">Coup de cœur</span>
      <Icon name="heart" className={cx(className, filled && "fill-current")} />
    </>
  );
}
