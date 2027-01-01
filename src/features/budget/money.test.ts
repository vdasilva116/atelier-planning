import { describe, expect, it } from "vitest";
import { fixedLines, formatCents, parseCents, skippedLines, summarize } from "./money";

const rent = {
  id: "1",
  kind: "expense" as const,
  label: "Loyer",
  amountCents: 60000,
  categoryId: "logement",
  isPrivate: false,
  dayOfMonth: 31,
  startMonth: "2027-01",
  endMonth: "2027-02",
};

describe("montants", () => {
  it.each([
    ["12,50", 1250],
    ["1 200 €", 120000],
    ["0.1", 10],
    ["19,99", 1999],
  ])("lit %s", (text, cents) => expect(parseCents(text)).toBe(cents));
  it.each(["", "abc", "-5", "1,234", "1e5"])("refuse « %s »", (text) =>
    expect(parseCents(text)).toBeNull(),
  );
  it("cache les centimes inutiles", () => {
    expect(formatCents(60000).replace(/\s/g, " ")).toBe("600 €");
    expect(formatCents(1250).replace(/\s/g, " ")).toBe("12,50 €");
  });
});

describe("charges fixes", () => {
  it("apparaissent entre le premier et le dernier mois inclus", () => {
    expect(fixedLines([rent], "2026-12")).toEqual([]);
    expect(fixedLines([rent], "2027-02")[0].date).toBe("2027-02-28");
    expect(fixedLines([rent], "2027-03")).toEqual([]);
  });
  it("se modifient ou se mettent de côté pour un seul mois", () => {
    const row = {
      ...rent,
      endMonth: null,
      changes: {
        "2027-02": { label: "Loyer + charges", amountCents: 65000, dayOfMonth: 5 },
        "2027-03": { skipped: true as const },
      },
    };
    expect(fixedLines([row], "2027-02")[0]).toMatchObject({
      label: "Loyer + charges",
      amountCents: 65000,
      date: "2027-02-05",
      changed: true,
    });
    expect(fixedLines([row], "2027-03")).toEqual([]);
    expect(skippedLines([row], "2027-03")).toHaveLength(1);
    expect(fixedLines([row], "2027-04")[0]).toMatchObject({ amountCents: 60000, changed: false });
  });
  it("comptent dans le total du mois", () => {
    const [line] = fixedLines([rent], "2027-01");
    const pay = { ...line, id: "2", kind: "income" as const, amountCents: 100000 };
    const s = summarize([line, pay]);
    expect([s.income, s.expense, s.left, s.byCategory.get("logement")]).toEqual([
      100000, 60000, 40000, 60000,
    ]);
  });
});
