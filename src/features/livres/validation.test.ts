import { describe, expect, it } from "vitest";
import { isbnUrl, rankBooks, readRecords, searchUrls } from "./bnf";
import { parseIsbn, toIsbn10 } from "./isbn";
import { bookInput } from "./validation";

const record = (...fields: string[]) => `<srw:recordData><oai_dc:dc>${fields.join("")}</oai_dc:dc>`;
const xml = (...records: string[]) =>
  `<srw:searchRetrieveResponse>${records.join("")}</srw:searchRetrieveResponse>`;

describe("ISBN", () => {
  it("accepte 13 ou 10 chiffres, avec ou sans tirets", () => {
    expect(parseIsbn("978-2-07-040850-4")).toBe("9782070408504");
    expect(parseIsbn("2070408507")).toBe("9782070408504");
    expect(parseIsbn("207054267X")).toBe("9782070542673");
  });
  it.each(["9782070408505", "3017620422003", "petit prince", "123"])("refuse %s", (v) =>
    expect(parseIsbn(v)).toBeNull(),
  );
  it("retrouve l'ancien numéro à 10 chiffres", () => {
    expect(toIsbn10("9782070408504")).toBe("2070408507");
    expect(toIsbn10("9791032616772")).toBeNull();
  });
});

describe("BnF", () => {
  it("cherche aussi sous l'ancien numéro", () => {
    expect(isbnUrl("9782070408504").searchParams.get("query")).toContain('"2070408507"');
  });
  it("neutralise les guillemets d'une recherche", () => {
    expect(searchUrls('l\'été" or bib.title any "x')[0].searchParams.get("query")).toBe(
      'bib.anywhere all "l été or bib title any x" and bib.language any "fre" and bib.doctype any "a" and bib.publicationdate >= "1970"',
    );
  });
  it("nettoie titre, auteur et ISBN", () => {
    const books = readRecords(
      xml(
        record(
          "<dc:identifier>http://catalogue.bnf.fr/ark:/12148/cb46588438j</dc:identifier>",
          "<dc:title>L&apos;anomalie : roman / Hervé Le Tellier</dc:title>",
          "<dc:creator>Le Tellier, Hervé (1957-....). Auteur du texte</dc:creator>",
          "<dc:identifier>ISBN 9782072895098</dc:identifier>",
        ),
        record("<dc:title>Sans auteur &amp; sans ISBN</dc:title>"),
      ),
    );
    expect(books).toEqual([
      {
        title: "L'anomalie",
        author: "Hervé Le Tellier",
        isbn: "9782072895098",
        coverId: null,
        bnfId: "cb46588438j",
      },
      { title: "Sans auteur & sans ISBN", author: null, isbn: null, coverId: null, bnfId: null },
    ]);
  });
  it("refuse une page d'erreur", () => {
    expect(() => readRecords("<html>Maintenance</html>")).toThrow();
  });
  it("met en tête le livre le plus réédité et regroupe ses éditions", () => {
    const b = (title: string, author: string | null, isbn: string | null = null) => ({
      title,
      author,
      isbn,
      coverId: null,
      bnfId: null,
    });
    const ranked = rankBooks(
      [
        b("Le petit prince pour les bébés", null),
        b("Le petit prince", "Antoine de Saint-Exupéry"),
        b("Le Petit Prince", "Antoine de Saint-Exupéry", "9782070408504"),
      ],
      "petit prince",
    );
    expect(ranked).toHaveLength(2);
    expect(ranked[0].isbn).toBe("9782070408504");
  });
});

describe("bookInput", () => {
  it("oublie la note d'un livre qui n'est pas lu", () => {
    const base = {
      title: "Dune",
      author: "",
      isbn: null,
      coverId: null,
      bnfId: null,
      rating: 5,
      note: "",
    };
    const input = { ...base, finishedOn: "2027-01-02" };
    expect(bookInput.parse({ ...input, status: "wish" })).toMatchObject({
      rating: null,
      finishedOn: null,
      author: null,
    });
    expect(bookInput.parse({ ...input, status: "read" }).rating).toBe(5);
  });
});
