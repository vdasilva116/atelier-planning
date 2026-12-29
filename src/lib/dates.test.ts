import { describe, expect, it } from "vitest";
import {
  addMonths,
  dayInMonth,
  fromLocal,
  isDateKey,
  monthGrid,
  startOfWeek,
  toKey,
  toTime,
} from "./dates";

describe("dates", () => {
  it("convertit l'heure de Paris en été comme en hiver", () => {
    expect(fromLocal("2027-01-15", "08:00").toISOString()).toBe("2027-01-15T07:00:00.000Z");
    expect(fromLocal("2027-07-15", "08:00").toISOString()).toBe("2027-07-15T06:00:00.000Z");
  });
  it("reste juste le jour du changement d'heure", () => {
    expect(fromLocal("2027-03-28", "00:00").toISOString()).toBe("2027-03-27T23:00:00.000Z");
    expect(fromLocal("2027-03-28", "12:00").toISOString()).toBe("2027-03-28T10:00:00.000Z");
    expect(fromLocal("2027-10-31", "00:00").toISOString()).toBe("2027-10-30T22:00:00.000Z");
    expect(fromLocal("2027-10-31", "12:00").toISOString()).toBe("2027-10-31T11:00:00.000Z");
  });
  it("retrouve le jour et l'heure de Paris", () => {
    const d = new Date("2026-12-31T23:30:00Z");
    expect([toKey(d), toTime(d)]).toEqual(["2027-01-01", "00:30"]);
  });
  it("commence la semaine le lundi", () => {
    expect(startOfWeek("2027-01-03")).toBe("2026-12-28");
    expect(startOfWeek("2026-12-28")).toBe("2026-12-28");
  });
  it("gère les mois", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(dayInMonth("2027-02", 31)).toBe("2027-02-28");
    const grid = monthGrid("2027-02");
    expect([grid[0], grid.at(-1), grid.length]).toEqual(["2027-02-01", "2027-02-28", 28]);
  });
  it("refuse les dates impossibles", () => {
    expect(isDateKey("2027-02-30")).toBe(false);
    expect(isDateKey("2027-02-28")).toBe(true);
  });
});
