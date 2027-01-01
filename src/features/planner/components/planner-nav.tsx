"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/modal";
import { chipClass, cx } from "@/components/ui";
import { CYCLE, MAIN_SECTIONS, sections as common } from "../sections";

type Person = { slug: string; name: string };

/** Choix du planner (le mien, ceux des autres) et des rubriques. */
export function PlannerNav({
  current,
  people,
  canEdit,
  hasCycle,
}: {
  current: Person;
  people: Person[];
  canEdit: boolean;
  hasCycle: boolean;
}) {
  const sections = hasCycle ? [...common, CYCLE] : common;
  const pathname = usePathname();
  const base = `/planner/${current.slug}`;
  // On reste dans la même rubrique en passant d'un planner à l'autre.
  const section = `/${pathname.split("/")[3] ?? ""}`.replace(/\/$/, "");
  // Le cycle n'existe pas chez tout le monde : on retombe sur l'accueil.
  const kept = section === CYCLE.path ? "" : section;
  const [more, setMore] = useState(false);
  const extra = sections.slice(MAIN_SECTIONS);
  const isActive = (path: string) => section === path;

  return (
    <div className="mb-6 space-y-4 lg:mb-8">
      {people.length > 0 && (
        <nav aria-label="Planners" className="-mx-4 overflow-x-auto px-4 py-1">
          <ul className="flex w-max items-center gap-2">
            {[{ slug: "moi", name: "Moi" }, ...people].map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/planner/${p.slug}${kept}`}
                  aria-current={p.slug === current.slug ? "true" : undefined}
                  className={chipClass(p.slug === current.slug)}
                >
                  {p.name}
                </Link>
              </li>
            ))}
            {current.slug !== "moi" && (
              <li className="text-ink-muted pl-2 text-sm whitespace-nowrap">
                {canEdit ? "Tu peux modifier" : "Lecture seule"}
              </li>
            )}
          </ul>
        </nav>
      )}

      <nav aria-label="Rubriques" className="border-line hidden border-b lg:block">
        <ul className="-mb-px flex justify-between">
          {sections.map((s) => (
            <li key={s.path}>
              <Link
                href={base + s.path}
                aria-current={isActive(s.path) ? "page" : undefined}
                className={cx(
                  "flex items-center gap-1 border-b-2 px-1 py-3 text-[13px] transition",
                  isActive(s.path)
                    ? "border-accent text-ink font-semibold"
                    : "text-ink-muted hover:text-ink border-transparent",
                )}
              >
                <Icon name={s.icon} className="size-4" />
                {s.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Sur téléphone, les rubriques sont sous le pouce. */}
      <nav
        aria-label="Rubriques"
        className="bg-surface-raised border-line fixed inset-x-0 bottom-0 z-20 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid grid-cols-6">
          {sections.slice(0, MAIN_SECTIONS).map((s) => (
            <li key={s.path}>
              <Link
                href={base + s.path}
                aria-current={isActive(s.path) ? "page" : undefined}
                className={cx(
                  "flex h-15 flex-col items-center justify-center gap-1 text-[10px]",
                  isActive(s.path) ? "text-accent font-semibold" : "text-ink-muted",
                )}
              >
                <Icon name={s.icon} />
                {s.label}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setMore(true)}
              className={cx(
                "flex h-15 w-full flex-col items-center justify-center gap-1 text-[10px]",
                extra.some((s) => isActive(s.path))
                  ? "text-accent font-semibold"
                  : "text-ink-muted",
              )}
            >
              <Icon name="more" />
              Plus
            </button>
          </li>
        </ul>
      </nav>
      {more && (
        <Modal title="Plus" onClose={() => setMore(false)}>
          <ul className="grid grid-cols-2 gap-3">
            {extra.map((s) => (
              <li key={s.path}>
                <Link
                  href={base + s.path}
                  onClick={() => setMore(false)}
                  aria-current={isActive(s.path) ? "page" : undefined}
                  className={chipClass(isActive(s.path), "h-14! w-full justify-start!")}
                >
                  <Icon name={s.icon} />
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}
