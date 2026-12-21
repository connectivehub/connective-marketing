import { timingSafeEqual } from "node:crypto";

/** One read-only status key. The label names the agent, so a log line never names the key. */
export interface StatusApiKey {
  label: string;
  key: string;
}

const BEARER_PREFIX = "Bearer ";

/**
 * Reads STATUS_API_KEYS: comma-separated entries of "label:key". An entry
 * without a label or a key is ignored, so a malformed list authorizes nothing
 * rather than everything.
 */
export function parseStatusApiKeys(raw: string | undefined): StatusApiKey[] {
  const entries = (raw ?? "").split(",");
  const keys: StatusApiKey[] = [];
  for (const entry of entries) {
    const text = entry.trim();
    if (text === "") continue;
    const colon = text.indexOf(":");
    if (colon <= 0) continue;
    const label = text.slice(0, colon).trim();
    const key = text.slice(colon + 1).trim();
    if (label === "" || key === "") continue;
    keys.push({ label, key });
  }
  return keys;
}

/**
 * The key entry a request presents, or undefined. Every entry is compared in
 * constant time and without an early return, so the time taken does not say
 * which key was close.
 */
export function keyForAuthorization(
  authorizationHeader: string | null,
  keys: readonly StatusApiKey[],
): StatusApiKey | undefined {
  if (!authorizationHeader || !authorizationHeader.startsWith(BEARER_PREFIX)) return undefined;
  const presented = Buffer.from(authorizationHeader.slice(BEARER_PREFIX.length));
  let match: StatusApiKey | undefined;
  for (const entry of keys) {
    const wanted = Buffer.from(entry.key);
    const sameLength = presented.length === wanted.length;
    const equal = sameLength && timingSafeEqual(presented, wanted);
    if (equal && match === undefined) match = entry;
  }
  return match;
}
