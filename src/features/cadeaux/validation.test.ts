import { describe, expect, it } from "vitest";
import { cleanUrl, giftInput } from "./validation";

describe("cleanUrl", () => {
  it("complète une adresse collée sans https", () => {
    expect(cleanUrl("www.fnac.com/a?b=1")).toBe("https://www.fnac.com/a?b=1");
  });
  it.each(["javascript:alert(1)", "data:text/html,x", "bonjour", "ftp://a.fr"])("refuse %s", (v) =>
    expect(cleanUrl(v)).toBeNull(),
  );
});

describe("giftInput", () => {
  it("accepte un cadeau sans prix ni lien", () => {
    expect(giftInput.parse({ title: "Livre", priceCents: "", url: "", note: "" })).toEqual({
      title: "Livre",
      priceCents: null,
      url: null,
      note: null,
    });
  });
  it("refuse un prix ou un lien invalide", () => {
    const base = { title: "Livre", priceCents: "", url: "", note: "" };
    expect(giftInput.safeParse({ ...base, priceCents: "cher" }).success).toBe(false);
    expect(giftInput.safeParse({ ...base, url: "javascript:x" }).success).toBe(false);
  });
});
