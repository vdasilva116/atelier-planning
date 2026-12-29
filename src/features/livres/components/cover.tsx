"use client";

import { useState } from "react";
import { cx } from "@/components/ui";
import type { BookResult } from "../validation";

/** Adresses à essayer dans l'ordre : Open Library (images légères), puis la BnF. */
function coverUrls({ isbn, coverId, bnfId }: Pick<BookResult, "isbn" | "coverId" | "bnfId">) {
  const openLibrary = (path: string) =>
    `https://covers.openlibrary.org/b/${path}-M.jpg?default=false`;
  const urls = [];
  if (coverId) urls.push(openLibrary(`id/${coverId}`));
  else if (isbn) urls.push(openLibrary(`isbn/${isbn}`));
  if (bnfId) {
    urls.push(
      `https://catalogue.bnf.fr/couverture?appName=NE&idArk=ark:/12148/${bnfId}&couverture=1`,
    );
  }
  return urls;
}

/** Image absente, ou dessin « Visuel à venir » de la BnF (toujours en 500 × 500). */
const isMissing = (img: HTMLImageElement) =>
  img.naturalWidth === 0 || (img.naturalWidth === 500 && img.naturalHeight === 500);

/** Couverture du livre, ou une couverture simple avec son titre si elle est inconnue. */
export function Cover({
  title,
  author,
  isbn,
  coverId,
  bnfId,
  className,
}: BookResult & { className?: string }) {
  const [missing, setMissing] = useState<string[]>([]);
  const frame = cx("border-line aspect-2/3 overflow-hidden rounded-sm border", className);
  const url = coverUrls({ isbn, coverId, bnfId }).find((u) => !missing.includes(u));
  if (url) {
    const check = (img: HTMLImageElement) => {
      if (isMissing(img)) setMissing((m) => (m.includes(url) ? m : [...m, url]));
    };
    return (
      // eslint-disable-next-line @next/next/no-img-element -- images d'un autre site
      <img
        key={url}
        // L'image a pu finir de charger avant que la page soit active.
        ref={(img) => {
          if (img?.complete) check(img);
        }}
        src={url}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onLoad={(e) => check(e.currentTarget)}
        onError={(e) => check(e.currentTarget)}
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
      <span className="text-ink-muted line-clamp-2">{author}</span>
    </span>
  );
}
