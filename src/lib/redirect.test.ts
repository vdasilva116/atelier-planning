import { describe, expect, it } from "vitest";
import { DEFAULT_REDIRECT, safeRedirect } from "./redirect";

describe("safeRedirect", () => {
  it("garde les chemins du site", () => {
    expect(safeRedirect("/invitation/abc?x=1")).toBe("/invitation/abc?x=1");
  });
  it.each([null, "", "https://pirate.fr", "//pirate.fr", "/\\pirate.fr", "javascript:alert(1)"])(
    "refuse %s",
    (value) => expect(safeRedirect(value)).toBe(DEFAULT_REDIRECT),
  );
});
