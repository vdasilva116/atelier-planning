import "server-only";
import { lookup } from "node:dns";
import http from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";
import { isPublicAddress, normalizeCalendarUrl } from "./net-guard";

const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 12_000;
const MAX_REDIRECTS = 5;

/** Résout le nom de domaine et refuse les adresses internes au moment même de la connexion. */
const publicLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 4);
    if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(new Error("Adresse interne refusée"), "", 4);
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

function get(url: string, signal: AbortSignal): Promise<{ body: string } | { redirect: string }> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith("https:") ? https : http;
    const request = client.get(
      url,
      { lookup: publicLookup, signal, headers: { accept: "text/calendar, */*;q=0.5" } },
      (response) => {
        const status = response.statusCode ?? 0;
        if (status >= 300 && status < 400 && response.headers.location) {
          response.destroy();
          return resolve({ redirect: new URL(response.headers.location, url).toString() });
        }
        if (status !== 200) {
          response.destroy();
          return reject(new Error(`Réponse ${status}`));
        }
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) response.destroy(new Error("Agenda trop volumineux"));
          else chunks.push(chunk);
        });
        response.on("end", () => resolve({ body: Buffer.concat(chunks).toString("utf8") }));
        response.on("error", reject);
      },
    );
    request.on("error", reject);
  });
}

export async function fetchIcs(start: string): Promise<string> {
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let url = normalizeCalendarUrl(start);
  for (let i = 0; url && i <= MAX_REDIRECTS; i++) {
    const result = await get(url, signal);
    if ("body" in result) return result.body;
    url = normalizeCalendarUrl(result.redirect);
  }
  throw new Error("Lien invalide");
}
