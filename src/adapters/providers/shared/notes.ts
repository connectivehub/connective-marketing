import { vendorError } from "./http";

export function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

export function str(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

export function list(provider: string, value: unknown, what: string): unknown[] {
  if (!Array.isArray(value)) {
    throw vendorError(provider, "unknown", `${provider} returned a reply without ${what}`);
  }
  return value;
}

export function sinceTime(provider: string, sinceIso: string): number {
  const since = Date.parse(sinceIso);
  if (Number.isNaN(since)) {
    throw vendorError(provider, "invalid_input", `sinceIso "${sinceIso}" is not a date`);
  }
  return since;
}

// Neither Granola nor Notion has a field for either mark, so the call's title carries them.
// "[use]" lets a call in. "off record" or "off the record", spaced or hyphenated, keeps it
// out, and wins over "[use]".
const USE_TAG = /\[use\]/gi;
const OFF_RECORD = /\boff[\s-]*(the[\s-]*)?record\b/i;

export function titledOffRecord(title: string | undefined): boolean {
  return title !== undefined && OFF_RECORD.test(title);
}

/** What a title says about its call, and the title without the tag, which is the one to keep. */
export function readTitle(title = ""): { title?: string; usable: boolean; offRecord: boolean } {
  const untagged = title.replace(USE_TAG, " ");
  const kept = untagged.replace(/\s+/g, " ").trim();
  const offRecord = titledOffRecord(title);
  return { ...(kept ? { title: kept } : {}), usable: untagged !== title && !offRecord, offRecord };
}
