import { describe, expect, it } from "vitest";
import { missingIngredients, parseIngredients } from "./validation";

describe("parseIngredients", () => {
  it("sépare par ligne ou virgule, sans doublon ni puce", () => {
    expect(parseIngredients("- Pâtes\nlardons, crème\n\npâtes")).toEqual([
      "Pâtes",
      "lardons",
      "crème",
    ]);
  });
  it("ne coupe pas un nombre décimal", () => {
    expect(parseIngredients("1,5 L de lait")).toEqual(["1,5 L de lait"]);
  });
});

describe("missingIngredients", () => {
  it("ajoute seulement ce qui manque pour les plats prévus", () => {
    const dishes = [
      { name: "Carbonara", ingredients: ["Pâtes", "Lardons"] },
      { name: "Gratin de pâtes", ingredients: ["pâtes", "Gruyère"] },
      { name: "Soupe", ingredients: ["Poireaux"] },
    ];
    const meals = [{ title: "carbonara" }, { title: "Gratin de pâtes" }, { title: "Resto" }];
    expect(missingIngredients(meals, dishes, ["lardons"])).toEqual(["Pâtes", "Gruyère"]);
  });
});
