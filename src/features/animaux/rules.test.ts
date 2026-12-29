import { describe, expect, it } from "vitest";
import { daysLeft, nextCare, petAge, restart, shoppingLabel } from "./rules";
import { supplyInput } from "./validation";

describe("réserves", () => {
  const bag = { startedOn: "2027-01-01", lastsDays: 30 };
  it("compte les jours restants", () => {
    expect(daysLeft(bag, "2027-01-01")).toBe(30);
    expect(daysLeft(bag, "2027-02-02")).toBe(-2);
    expect(daysLeft({ ...bag, lastsDays: null }, "2027-01-01")).toBeNull();
  });
  it("ajoute le nouveau paquet à ce qui reste", () => {
    const startedOn = restart(bag, "2027-01-27");
    expect(daysLeft({ ...bag, startedOn }, "2027-01-27")).toBe(4 + 30);
  });
  it("repart d'aujourd'hui quand c'est fini", () => {
    expect(restart(bag, "2027-03-01")).toBe("2027-03-01");
  });
  it("limite le texte envoyé aux courses", () => {
    expect(shoppingLabel({ name: "Litière", detail: null })).toBe("Litière");
    expect(shoppingLabel({ name: "x".repeat(60), detail: "y".repeat(60) })).toHaveLength(80);
  });
  it("accepte une durée vide mais pas zéro", () => {
    const base = { petId: "", name: "Croquettes", detail: "", startedOn: "2027-01-01" };
    expect(supplyInput.parse({ ...base, lastsDays: "" }).lastsDays).toBeNull();
    expect(supplyInput.parse({ ...base, lastsDays: "45" }).lastsDays).toBe(45);
    expect(supplyInput.safeParse({ ...base, lastsDays: "0" }).success).toBe(false);
  });
});

describe("soins", () => {
  it("calcule la prochaine date", () => {
    expect(nextCare("d7", "2027-12-29")).toBe("2028-01-05");
    expect(nextCare("m1", "2027-01-31")).toBe("2027-02-28");
    expect(nextCare("m12", "2028-02-29")).toBe("2029-02-28");
    expect(nextCare(null, "2027-01-01")).toBeNull();
  });
});

it("donne l'âge", () => {
  expect(petAge("2024-06-15", "2027-06-14")).toBe("2 ans");
  expect(petAge("2024-06-15", "2027-06-15")).toBe("3 ans");
  expect(petAge("2027-01-10", "2027-06-15")).toBe("5 mois");
  expect(petAge("2028-01-01", "2027-06-15")).toBeNull();
});
