import { describe, expect, it } from "vitest";
import { parseIcs } from "./ics";

const ics = (...events: string[]) =>
  ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:test", ...events, "END:VCALENDAR"].join("\r\n");
const vevent = (...lines: string[]) =>
  ["BEGIN:VEVENT", "UID:1", ...lines, "END:VEVENT"].join("\r\n");
const parse = (s: string) => parseIcs(s, "2027-01-01", "2027-12-31");

describe("parseIcs", () => {
  it("convertit l'UTC en heure de Paris", () => {
    const [e] = parse(
      ics(vevent("DTSTART:20270115T070000Z", "DTEND:20270115T090000Z", "SUMMARY:Stats\\, TD")),
    );
    expect(e).toMatchObject({
      title: "Stats, TD",
      startDate: "2027-01-15",
      startTime: "08:00",
      endTime: "10:00",
    });
  });
  it("respecte le fuseau indiqué, même sans sa définition", () => {
    const [e] = parse(
      ics(
        vevent(
          "DTSTART;TZID=America/New_York:20270115T080000",
          "DTEND;TZID=America/New_York:20270115T090000",
        ),
      ),
    );
    expect(e).toMatchObject({ title: "Sans titre", startTime: "14:00", endTime: "15:00" });
  });
  it("lit un fuseau maison décrit dans le fichier (Outlook)", () => {
    const zone = [
      "BEGIN:VTIMEZONE",
      "TZID:Fuseau Outlook",
      "BEGIN:STANDARD",
      "DTSTART:16010101T000000",
      "TZOFFSETFROM:+0000",
      "TZOFFSETTO:+0000",
      "END:STANDARD",
      "END:VTIMEZONE",
    ].join("\r\n");
    const [e] = parse(
      ics(zone, vevent("DTSTART;TZID=Fuseau Outlook:20270115T080000", "DURATION:PT1H")),
    );
    expect(e).toMatchObject({ startTime: "09:00", endTime: "10:00" });
  });
  it("garde les heures sans fuseau telles quelles", () => {
    const [e] = parse(ics(vevent("DTSTART:20270115T080000", "DTEND:20270115T100000")));
    expect(e).toMatchObject({ startTime: "08:00", endTime: "10:00" });
  });
  it("rend la fin incluse pour une journée entière", () => {
    const [e] = parse(ics(vevent("DTSTART;VALUE=DATE:20270201", "DTEND;VALUE=DATE:20270206")));
    expect(e).toMatchObject({ startDate: "2027-02-01", endDate: "2027-02-05", startTime: null });
  });
  it("déplie une série, son exclusion et sa séance déplacée, à travers l'heure d'été", () => {
    const list = parse(
      ics(
        vevent(
          "SUMMARY:Cours",
          "DTSTART;TZID=Europe/Paris:20270322T080000",
          "DTEND;TZID=Europe/Paris:20270322T100000",
          "RRULE:FREQ=WEEKLY;COUNT=4",
          "EXDATE;TZID=Europe/Paris:20270329T080000",
        ),
        vevent(
          "SUMMARY:Cours déplacé",
          "RECURRENCE-ID;TZID=Europe/Paris:20270405T080000",
          "DTSTART;TZID=Europe/Paris:20270406T140000",
          "DTEND;TZID=Europe/Paris:20270406T160000",
        ),
      ),
    );
    expect(list.map((e) => [e.title, e.startDate, e.startTime])).toEqual([
      ["Cours", "2027-03-22", "08:00"],
      ["Cours déplacé", "2027-04-06", "14:00"],
      ["Cours", "2027-04-12", "08:00"],
    ]);
  });
  it("s'arrête sur une série infinie et ignore les annulations", () => {
    const daily = vevent("DTSTART;VALUE=DATE:20270101", "RRULE:FREQ=DAILY");
    expect(parse(ics(daily))).toHaveLength(365);
    expect(parse(ics(vevent("DTSTART:20270115T080000", "STATUS:CANCELLED")))).toEqual([]);
  });
  it("refuse ce qui n'est pas un agenda", () => {
    expect(() => parse("<html>Connexion</html>")).toThrow();
  });
});
