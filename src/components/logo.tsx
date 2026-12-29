import { site } from "@/config/site";

/** Le symbole : une arche (la porte de l'atelier) et un calendrier. Le même dessin que src/app/icon.svg. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path fill="#17785A" d="M12 56V30a20 20 0 0 1 40 0v26q0 4-4 4H16q-4 0-4-4Z" />
      <rect x="21" y="33" width="22" height="19" rx="3" fill="#FBF7F0" />
      <path fill="#E3A03A" d="M24 33h16a3 3 0 0 1 3 3v3H21v-3a3 3 0 0 1 3-3Z" />
      <g fill="#17785A">
        <circle cx="27" cy="44" r="1.8" />
        <circle cx="32" cy="44" r="1.8" />
        <circle cx="37" cy="44" r="1.8" />
        <circle cx="27" cy="48.5" r="1.8" />
        <circle cx="32" cy="48.5" r="1.8" />
      </g>
    </svg>
  );
}

/** Logo complet : symbole + « atelier vds » + nom du produit en émeraude. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      {/* Sur téléphone, seul le nom du produit tient à côté du menu. */}
      <span
        className={`font-display text-2xl leading-none font-semibold whitespace-nowrap ${site.product ? "hidden sm:inline" : ""}`}
      >
        {site.brand}
      </span>
      {site.product && (
        <span className="text-accent text-lg leading-none font-medium whitespace-nowrap">
          {site.product}
        </span>
      )}
    </span>
  );
}
