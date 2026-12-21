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

// Neither Granola nor Notion has an off-record flag, so the call's title carries it:
// "off record" or "off the record", spaced or hyphenated. It only ever keeps a call out.
const OFF_RECORD = /\boff[\s-]*(the[\s-]*)?record\b/i;

export function titledOffRecord(title: string | undefined): boolean {
  return title !== undefined && OFF_RECORD.test(title);
}
