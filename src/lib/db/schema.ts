/**
 * Point d'entrée unique du schéma de la base.
 * Chaque fonctionnalité déclare ses tables dans src/features/<nom>/schema.ts
 * et on les ré-exporte ici pour que Drizzle les voie toutes.
 */
export * from "./auth-schema";
export * from "@/features/profil/schema";
export * from "@/features/planner/schema";
export * from "@/features/agenda/schema";
export * from "@/features/taches/schema";
export * from "@/features/menus/schema";
export * from "@/features/budget/schema";
export * from "@/features/sport/schema";
export * from "@/features/eau/schema";
export * from "@/features/livres/schema";
export * from "@/features/cadeaux/schema";
export * from "@/features/objectifs/schema";
export * from "@/features/animaux/schema";
export * from "@/features/films/schema";
export * from "@/features/collections/schema";
export * from "@/features/cycle/schema";
