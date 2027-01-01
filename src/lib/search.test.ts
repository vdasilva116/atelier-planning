import { describe, expect, it } from "vitest";
import { matches } from "./search";

describe("matches", () => {
  it("ignore accents, majuscules et ordre des mots", () => {
    expect(matches("poulain amelie", "Le Fabuleux Destin d’Amélie Poulain")).toBe(true);
    expect(matches("d'ame", "d’Amélie")).toBe(true);
    expect(matches("dune 1984", "Dune", 1984, null)).toBe(true);
  });
  it("demande tous les mots", () => {
    expect(matches("dune 2021", "Dune", 1984)).toBe(false);
  });
  it("accepte une recherche vide", () => expect(matches("  ", "Dune")).toBe(true));
});
