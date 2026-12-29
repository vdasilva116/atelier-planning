import { z } from "zod";

export const GLASS_ML = 250;
export const BOTTLE_ML = 500;
export const DEFAULT_WATER_GOAL = 1500;
export const MAX_DAY_ML = 10_000;

export const waterStep = z.union([z.literal(GLASS_ML), z.literal(BOTTLE_ML), z.literal(-GLASS_ML)]);
export const waterGoalInput = z.number().int().min(500).max(5000).multipleOf(250);

const litres = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
export const formatLitres = (ml: number) => `${litres.format(ml / 1000)} L`;
