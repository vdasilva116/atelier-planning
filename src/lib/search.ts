/** Texte sans accents ni majuscules, pour comparer. */
export const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[’]/g, "'").toLowerCase();

/** Vrai si chaque mot cherché se trouve dans l'un des textes. */
export function matches(query: string, ...texts: (string | number | null | undefined)[]) {
  const all = fold(texts.filter((t) => t != null).join(" "));
  return fold(query)
    .split(/\s+/)
    .every((word) => all.includes(word));
}
