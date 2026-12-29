import { BlockList, isIP } from "node:net";

/**
 * Le serveur télécharge une adresse donnée par l'utilisateur : sans filtre,
 * elle pourrait viser une machine interne. On n'autorise que l'internet public.
 */
const blocked = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 3],
] as const) {
  blocked.addSubnet(net, prefix, "ipv4");
}

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  // IPv6 : seules les adresses publiques (2000::/3) passent, hors tunnels vers de l'IPv4.
  if (family === 6) return /^[23][0-9a-f]{3}:/i.test(address) && !/^(2002|2001:0?:)/i.test(address);
  return false;
}

/** Nettoie un lien d'agenda (webcal:// → https://). Renvoie null s'il est inutilisable. */
export function normalizeCalendarUrl(value: string): string | null {
  try {
    const url = new URL(value.trim().replace(/^webcals?:\/\//i, "https://"));
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (isIP(host) && !isPublicAddress(host)) return null;
    return url.toString();
  } catch {
    return null;
  }
}
