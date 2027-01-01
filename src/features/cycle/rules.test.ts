import { describe, expect, it } from "vitest";
import { cycleText, dayKind, getCycle, periodConflict } from "./rules";

const p = (startDate: string, endDate: string | null = null) => ({ startDate, endDate });

describe("getCycle", () => {
  it("utilise 28 jours tant qu'il n'y a qu'un cycle", () => {
    const c = getCycle([p("2027-01-01", "2027-01-05")], "2027-01-10");
    expect(c.cycleDays).toBe(28);
    expect(c.current).toMatchObject({ day: 10, ongoing: false, late: 0 });
    expect(c.predictions[0]).toEqual({
      start: "2027-01-29",
      end: "2027-02-02",
      fertileFrom: "2027-01-10",
      fertileTo: "2027-01-16",
    });
    expect(c.predictions[1].start).toBe("2027-02-26");
  });

  it("fait la moyenne et ignore un mois oublié", () => {
    const list = [p("2026-08-01"), p("2026-08-31"), p("2026-11-29"), p("2026-12-25", "2026-12-28")];
    const c = getCycle(list.reverse(), "2027-01-02");
    expect(c.lengths).toEqual([30, 26]);
    expect(c.cycleDays).toBe(28);
    expect(c.periodDays).toBe(4);
  });

  it("compte le retard et décale les prévisions", () => {
    const c = getCycle([p("2026-12-01", "2026-12-05")], "2027-01-01");
    expect(c.current?.late).toBe(3);
    expect(c.predictions[0].start).toBe("2027-01-01");
    expect(cycleText(c, "2027-01-01").title).toBe("Retard de 3 jours");
  });

  it("n'estime plus rien après 60 jours sans règles", () => {
    const c = getCycle([p("2026-10-01")], "2027-01-01");
    expect(c.predictions).toEqual([]);
    expect(cycleText(c, "2027-01-01").title).toBe("Dernières règles il y a 92 jours");
  });

  it("gère un suivi vide", () => {
    const c = getCycle([], "2027-01-01");
    expect(c.current).toBeNull();
    expect(cycleText(c, "2027-01-01").title).toBe("Rien de noté");
  });
});

describe("dayKind", () => {
  const today = "2027-01-20";
  const list = [p("2027-01-01")];
  const c = getCycle(list, today);
  it("arrête des règles sans fin notée au bout de 10 jours", () => {
    expect(c.current?.ongoing).toBe(false);
    expect(dayKind("2027-01-10", list, c, today)).toBe("period");
    expect(dayKind("2027-01-11", list, c, today)).toBe("fertile");
  });
  it("distingue règles prévues et jours ordinaires", () => {
    expect(dayKind("2027-01-29", list, c, today)).toBe("predicted");
    expect(dayKind("2027-01-20", list, c, today)).toBeNull();
  });
  it("ne dépasse pas aujourd'hui pour des règles en cours", () => {
    const now = getCycle(list, "2027-01-03");
    expect(now.current?.ongoing).toBe(true);
    expect(dayKind("2027-01-04", list, now, "2027-01-03")).toBeNull();
  });
});

describe("periodConflict", () => {
  it("refuse deux débuts trop proches ou qui se chevauchent", () => {
    expect(periodConflict(p("2027-01-10"), [p("2027-01-01")])).not.toBeNull();
    expect(periodConflict(p("2026-12-25"), [p("2027-01-01")])).not.toBeNull();
    expect(periodConflict(p("2027-01-28"), [p("2027-01-01", "2027-01-05")])).toBeNull();
  });
});
