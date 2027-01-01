"use client";

import { Icon } from "@/components/icons";
import { Input } from "@/components/ui";

/** Barre de recherche qui filtre une liste déjà affichée. */
export function SearchInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <div className="relative">
      <Icon
        name="search"
        className="text-ink-muted pointer-events-none absolute top-3 left-3.5 size-5"
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
        enterKeyHint="search"
        className="pl-11!"
      />
    </div>
  );
}
