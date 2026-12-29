import { describe, expect, it } from "vitest";
import { expandDates, layoutDay, onDay, statusAt, timeLabel } from "./occurrences";

const base = {
  startDate: "2027-01-04",
  endDate: "2027-01-04",
  recurrence: "weekly" as const,
  until: null,
  skipped: [] as string[],
};
const at = (title: string, startTime: string, endTime: string, endDate = "2027-01-04") => ({
  title,
  startDate: "2027-01-04",
  startTime,
  endDate,
  endTime,
});

describe("expandDates", () => {
  it("répète chaque semaine sans les dates retirées", () => {
    expect(expandDates({ ...base, skipped: ["2027-01-18"] }, "2027-01-10", "2027-01-31")).toEqual([
      "2027-01-11",
      "2027-01-25",
    ]);
  });
  it("s'arrête à la date de fin incluse", () => {
    expect(expandDates({ ...base, until: "2027-01-11" }, "2027-01-01", "2027-03-01")).toEqual([
      "2027-01-04",
      "2027-01-11",
    ]);
  });
  it("garde le rythme une semaine sur deux, même loin dans le futur", () => {
    expect(
      expandDates({ ...base, recurrence: "biweekly" }, "2028-01-03", "2028-01-16"),
    ).toHaveLength(1);
  });
  it("ramène le 31 au dernier jour des mois courts", () => {
    const e = { ...base, startDate: "2027-01-31", endDate: "2027-01-31" };
    expect(expandDates({ ...e, recurrence: "monthly" }, "2027-02-01", "2027-03-31")).toEqual([
      "2027-02-28",
      "2027-03-31",
    ]);
  });
  it("garde un événement commencé avant l'intervalle", () => {
    const e = { ...base, recurrence: "none" as const, endDate: "2027-01-08" };
    expect(expandDates(e, "2027-01-07", "2027-01-20")).toEqual(["2027-01-04"]);
    expect(expandDates(e, "2027-01-09", "2027-01-20")).toEqual([]);
  });
});

describe("layoutDay", () => {
  it("met côte à côte ce qui se chevauche, et réutilise les colonnes libres", () => {
    const blocks = layoutDay(
      [at("A", "08:00", "10:00"), at("B", "09:00", "11:00"), at("C", "10:00", "12:00")],
      "2027-01-04",
    );
    expect(blocks.map((b) => [b.item.title, b.column, b.columns])).toEqual([
      ["A", 0, 2],
      ["B", 1, 2],
      ["C", 0, 2],
    ]);
  });
  it("garde toute la largeur quand les événements se suivent", () => {
    const blocks = layoutDay([at("A", "08:00", "10:00"), at("B", "10:00", "11:00")], "2027-01-04");
    expect(blocks.every((b) => b.columns === 1)).toBe(true);
  });
  it("coupe un événement de nuit à minuit", () => {
    const night = [at("Train", "22:00", "06:00", "2027-01-05")];
    expect(layoutDay(night, "2027-01-04")[0]).toMatchObject({ top: 1320, end: 1440 });
    expect(layoutDay(night, "2027-01-05")[0]).toMatchObject({ top: 0, end: 360 });
    expect(timeLabel(night[0], "2027-01-05")).toBe("Jusqu’à 06:00");
  });
  it("ne déborde pas sur le lendemain quand ça finit à minuit", () => {
    expect(onDay([at("Fête", "20:00", "00:00", "2027-01-05")], "2027-01-05")).toEqual([]);
  });
});

describe("statusAt", () => {
  const list = [at("Cours", "08:00", "10:00"), at("Dentiste", "14:00", "15:00")];
  it.each([
    ["09:00", "Cours jusqu’à 10:00"],
    ["10:00", "Libre jusqu’à 14:00"],
    ["18:00", "Libre, journée terminée"],
  ])("à %s : %s", (time, text) => {
    expect(statusAt(list, "2027-01-04", time).text).toBe(text);
  });
  it("journée vide", () => {
    expect(statusAt([], "2027-01-04", "09:00").text).toBe("Libre aujourd’hui");
  });
});
