const digits = (value: string) => value.replace(/[\s-]/g, "").toUpperCase();

function check13(first12: string) {
  const sum = [...first12].reduce((n, d, i) => n + Number(d) * (i % 2 ? 3 : 1), 0);
  return String((10 - (sum % 10)) % 10);
}
function check10(first9: string) {
  const sum = [...first9].reduce((n, d, i) => n + Number(d) * (10 - i), 0);
  const c = (11 - (sum % 11)) % 11;
  return c === 10 ? "X" : String(c);
}

/** Code-barres d'un livre : commence par 978 ou 979, avec un dernier chiffre de contrôle juste. */
export const isIsbn13 = (v: string) =>
  /^97[89]\d{10}$/.test(v) && check13(v.slice(0, 12)) === v[12];

/** Lit un ISBN à 10 ou 13 chiffres, avec ou sans tirets. Renvoie toujours la forme à 13 chiffres. */
export function parseIsbn(value: string): string | null {
  const v = digits(value);
  if (isIsbn13(v)) return v;
  if (/^\d{9}[\dX]$/.test(v) && check10(v.slice(0, 9)) === v[9]) {
    const body = `978${v.slice(0, 9)}`;
    return body + check13(body);
  }
  return null;
}

/** Forme à 10 chiffres, sous laquelle sont classés les livres d'avant 2007. */
export function toIsbn10(isbn13: string): string | null {
  if (!isbn13.startsWith("978")) return null;
  const body = isbn13.slice(3, 12);
  return body + check10(body);
}
