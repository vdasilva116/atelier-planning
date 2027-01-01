"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { syncStale } from "@/features/agenda/actions";

/**
 * Garde le planner à jour : agendas iCal à l'ouverture, puis données relues
 * quand on revient sur l'app (l'autre a pu changer quelque chose entre-temps).
 * slugs : les planners à garder à jour, séparés par des virgules.
 */
export function KeepFresh({ slugs }: { slugs: string }) {
  const router = useRouter();
  useEffect(() => {
    const sync = () => {
      for (const slug of slugs.split(",")) syncStale(slug).catch(() => {});
    };
    sync();
    let last = Date.now();
    const onVisible = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 30_000) return;
      last = Date.now();
      router.refresh();
      sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [slugs, router]);
  return null;
}
