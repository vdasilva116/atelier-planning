"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { syncStale } from "@/features/agenda/actions";

/**
 * Garde le planner à jour : agendas iCal à l'ouverture, puis données relues
 * quand on revient sur l'app (l'autre a pu changer quelque chose entre-temps).
 */
export function KeepFresh({ slug }: { slug: string }) {
  const router = useRouter();
  useEffect(() => {
    const sync = () => void syncStale(slug).catch(() => {});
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
  }, [slug, router]);
  return null;
}
