import { describe, expect, it } from "vitest";
import { isPublicAddress, normalizeCalendarUrl } from "./net-guard";

describe("isPublicAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "192.168.1.1",
    "169.254.169.254",
    "::1",
    "fd00::1",
    "::ffff:127.0.0.1",
    "0.0.0.0",
  ])("bloque %s", (ip) => expect(isPublicAddress(ip)).toBe(false));
  it.each(["142.250.75.238", "2a00:1450:4007:80e::200e", "2001:4860:4860::8888"])(
    "autorise %s",
    (ip) => expect(isPublicAddress(ip)).toBe(true),
  );
});

describe("normalizeCalendarUrl", () => {
  it("transforme webcal en https", () => {
    expect(normalizeCalendarUrl(" webcal://ecole.fr/a.ics ")).toBe("https://ecole.fr/a.ics");
  });
  it.each([
    "file:///etc/passwd",
    "http://127.0.0.1/",
    "http://2130706433/",
    "http://[::1]/",
    "bonjour",
  ])("refuse %s", (url) => expect(normalizeCalendarUrl(url)).toBeNull());
});
