import type { IconName } from "@/components/icons";

/** Rubriques du planner, dans l'ordre de la navigation. */
export const MAIN_SECTIONS = 5; // les premières sont dans la barre du téléphone, le reste dans « Plus »

type Section = { path: string; label: string; icon: IconName };

/** Affichée seulement quand le suivi du cycle est accessible (voir cycle/access.ts). */
export const CYCLE: Section = { path: "/cycle", label: "Cycle", icon: "cycle" };

export const sections: Section[] = [
  { path: "", label: "Aujourd’hui", icon: "today" },
  { path: "/agenda", label: "Agenda", icon: "calendar" },
  { path: "/taches", label: "Tâches", icon: "tasks" },
  { path: "/menus", label: "Menus", icon: "meals" },
  { path: "/budget", label: "Budget", icon: "budget" },
  { path: "/sport", label: "Sport", icon: "sport" },
  { path: "/objectifs", label: "Objectifs", icon: "goal" },
  { path: "/animaux", label: "Animaux", icon: "paw" },
  { path: "/livres", label: "Livres", icon: "book" },
  { path: "/films", label: "Films", icon: "film" },
  { path: "/cadeaux", label: "Cadeaux", icon: "gift" },
  { path: "/recap", label: "Récap", icon: "recap" },
];
