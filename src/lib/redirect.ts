export const DEFAULT_REDIRECT = "/planner/moi";

/**
 * Destination après connexion. On n'accepte que les chemins du site :
 * sinon un lien piégé pourrait envoyer vers un autre site juste après la connexion.
 */
export function safeRedirect(value: string | null): string {
  if (!value || !value.startsWith("/")) return DEFAULT_REDIRECT;
  const base = "http://interne";
  try {
    const url = new URL(value, base);
    return url.origin === base ? url.pathname + url.search + url.hash : DEFAULT_REDIRECT;
  } catch {
    return DEFAULT_REDIRECT;
  }
}
