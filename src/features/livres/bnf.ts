import { parseIsbn, toIsbn10 } from "./isbn";
import type { BookResult } from "./validation";

/**
 * Catalogue général de la BnF (service SRU, gratuit et sans clé) : il reçoit
 * les livres publiés en France. Ce fichier prépare la question et lit la réponse.
 */
const SRU = "https://catalogue.bnf.fr/api/SRU";
const SHOWN = 8;

const words = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const small = new Set("a au aux d de des du en et l la le les un une".split(" "));
const keywords = (text: string) => {
  const all = words(text);
  const kept = all.filter((w) => !small.has(w));
  return kept.length ? kept : all;
};

function sruUrl(query: string, max: number) {
  const url = new URL(SRU);
  url.search = new URLSearchParams({
    version: "1.2",
    operation: "searchRetrieve",
    recordSchema: "dublincore",
    maximumRecords: String(max),
    query,
  }).toString();
  return url;
}

export function isbnUrl(isbn13: string) {
  const isbn10 = toIsbn10(isbn13);
  const terms = [`bib.ean adj "${isbn13}"`, `bib.isbn adj "${isbn13}"`];
  if (isbn10) terms.push(`bib.isbn adj "${isbn10}"`);
  return sruUrl(terms.join(" or "), 3);
}

/**
 * Livres imprimés en français depuis 1970. Deux questions, à poser en même temps :
 * les mots n'importe où (titre + auteur), et les mots dans le nom de l'auteur.
 */
export function searchUrls(text: string) {
  // On ne garde que lettres et chiffres : impossible de détourner la requête avec des guillemets.
  const terms = (text.match(/[\p{L}\p{N}]+/gu) ?? []).join(" ");
  const french = 'bib.language any "fre" and bib.doctype any "a" and bib.publicationdate >= "1970"';
  return ["bib.anywhere", "bib.author"].map((field) =>
    sruUrl(`${field} all "${terms}" and ${french}`, 50),
  );
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (s: string) =>
  s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, e: string) => {
    if (e[0] !== "#") return entities[e] ?? all;
    const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });

/** « L'anomalie : roman / Hervé Le Tellier » → « L'anomalie ». */
function cleanTitle(raw: string) {
  return raw
    .split(" / ")[0]
    .replace(/\s*\(\).*$/, "") // « Titre () Auteur »
    .replace(/\s*\[[^\]]*\]?/g, "")
    .replace(/\s*\(nouvelle éd[^)]*\)/i, "")
    .replace(/\s*:\s*(roman|récit|nouvelles|théâtre|poèmes|essai)s?\s*$/i, "")
    .trim();
}

/** « Saint-Exupéry, Antoine de (1900-1944). Auteur du texte » → « Antoine de Saint-Exupéry ». */
function cleanAuthor(raw: string) {
  const name = raw
    .replace(/\s*\(.*$/, "")
    .replace(/\.\s*(Auteur|Autrice|Illustrat|Traduct).*$/, "");
  const [last, first] = name.split(/,\s*/);
  return (first ? `${first} ${last}` : last).trim() || null;
}

export function readRecords(xml: string): BookResult[] {
  if (!xml.includes("searchRetrieveResponse")) throw new Error("Réponse BnF inattendue");
  return xml
    .split(/<srw:recordData[^>]*>/)
    .slice(1)
    .flatMap((record) => {
      const values = (tag: string) =>
        [...record.matchAll(new RegExp(`<dc:${tag}(?: [^>]*)?>([^<]*)</dc:${tag}>`, "g"))].map(
          (m) => decode(m[1]).trim(),
        );
      const title = cleanTitle(values("title")[0] ?? "");
      if (!title) return [];
      const creators = values("creator");
      const author = creators.find((c) => /auteur du texte/i.test(c)) ?? creators[0];
      const ids = values("identifier");
      const isbn = ids.find((v) => /^ISBN /i.test(v));
      const ark = ids.map((v) => v.match(/ark:\/12148\/(cb\d{8}[\da-z])$/)?.[1]).find(Boolean);
      return [
        {
          title: title.slice(0, 300),
          author: author ? (cleanAuthor(author)?.slice(0, 200) ?? null) : null,
          isbn: isbn ? parseIsbn(isbn.slice(5)) : null,
          coverId: null,
          bnfId: ark ?? null,
        },
      ];
    });
}

/**
 * La BnF ne trie pas par pertinence. On regroupe les éditions d'un même livre :
 * plus il a été réédité et plus son titre ressemble à la recherche, plus il remonte.
 */
export function rankBooks(books: BookResult[], query: string): BookResult[] {
  const asked = new Set(keywords(query));
  const groups = new Map<string, { book: BookResult; editions: number }>();
  const seen = new Set<string>();
  for (const book of books) {
    // La même notice peut revenir dans les deux réponses.
    const same = `${book.isbn}|${book.title}|${book.author}`;
    if (book.isbn && seen.has(same)) continue;
    seen.add(same);
    const key = `${words(book.title).join(" ")}|${words(book.author ?? "")
      .sort()
      .join(" ")}`;
    const group = groups.get(key);
    if (!group) groups.set(key, { book, editions: 1 });
    else {
      group.editions++;
      if (!group.book.isbn && book.isbn) group.book = book;
    }
  }
  return [...groups.values()]
    .map(({ book, editions }) => {
      const title = keywords(book.title);
      const author = new Set(words(book.author ?? ""));
      const known = new Set([...title, ...author]);
      const found = [...asked].filter((w) => known.has(w)).length / asked.size;
      // Chercher « Albert Camus » doit donner ses livres avant ceux qui parlent de lui.
      const byAuthor = [...asked].every((w) => author.has(w));
      const precise = byAuthor ? 1.5 : title.filter((w) => asked.has(w)).length / title.length;
      return {
        book,
        score: found * 3 + precise * 1.5 + Math.log2(editions) * 0.6 + (book.isbn ? 1 : 0),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, SHOWN)
    .map((g) => g.book);
}
