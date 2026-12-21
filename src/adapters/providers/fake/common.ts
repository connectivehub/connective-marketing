import { AdapterException, type AdapterError } from "../../types";

export const FAKE_PROVIDER = "fake";

// Fixed clock for every fake, so timestamps never drift between runs.
export const FAKE_NOW = "2026-01-01T00:00:00.000Z";

export interface FakeCall {
  method: string;
  input?: unknown;
}

// Shared by every fake: records each call and, when told to, fails with a seeded AdapterError.
export class FakeBase {
  readonly calls: FakeCall[] = [];
  failWith?: AdapterError;

  protected enter(method: string, input?: unknown): void {
    this.calls.push({ method, input });
    if (this.failWith) throw new AdapterException(this.failWith);
  }
}

export function invalidInput(message: string): AdapterException {
  return new AdapterException({
    provider: FAKE_PROVIDER,
    code: "invalid_input",
    message,
    retryable: false,
  });
}

export function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return (list as readonly unknown[]).includes(value);
}
