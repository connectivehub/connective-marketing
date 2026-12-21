import { checkClientName } from "../guardrails/checks.ts";
import { loadGuardrailConfig } from "../guardrails/index.ts";

export const WITHHELD = "[withheld]";

/**
 * Replaces a free-text field with "[withheld]" when it names a client on the
 * blocklist. Only names listed in GUARDRAIL_CLIENT_BLOCKLIST are caught.
 */
export function withClientNamesWithheld(text: string, blocklist: readonly string[]): string {
  return checkClientName([text], [...blocklist]).pass ? text : WITHHELD;
}

export function loadClientBlocklist(): string[] {
  return loadGuardrailConfig(process.env).clientBlocklist;
}
