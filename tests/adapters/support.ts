import { afterEach, beforeEach, expect, vi } from "vitest";
import type { Fetch } from "../../src/adapters/providers/shared/http";
import { AdapterException, type AdapterError } from "../../src/adapters/types";

// T01b: no test in this suite may perform a network call. Any fetch attempt fails the test,
// so a fake that quietly reached for a vendor API would be caught here.
export function useNoNetwork(): void {
  beforeEach(() => {
    vi.stubGlobal("fetch", () => {
      throw new Error("network call attempted in an adapter test");
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
}

// A fetch that never answers by itself: it settles only when the request's abort signal
// fires, which is what a vendor that has stopped responding looks like to an adapter.
export function stallingFetch(): Fetch {
  return ((_input: RequestInfo | URL, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      const fail = () => reject(new DOMException("The operation was aborted.", "AbortError"));
      if (init?.signal?.aborted) fail();
      else init?.signal?.addEventListener("abort", fail, { once: true });
    })) as Fetch;
}

export function expectNonEmptyName(adapter: { name: string }): void {
  expect(typeof adapter.name).toBe("string");
  expect(adapter.name.trim().length).toBeGreaterThan(0);
}

type Outcome = { kind: "value"; value: unknown } | { kind: "thrown"; error: unknown };

async function outcomeOf(run: () => Promise<unknown>): Promise<Outcome> {
  try {
    return { kind: "value", value: await run() };
  } catch (error) {
    return { kind: "thrown", error };
  }
}

function describeThrown(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return JSON.stringify(error);
}

// Adapters report failures two ways: reject with the typed AdapterException, or resolve a
// result carrying { status: "failed", error } (the publisher's PublishResult). Both are fine;
// a raw vendor error is not.
export async function adapterErrorFrom(run: () => Promise<unknown>): Promise<AdapterError> {
  const outcome = await outcomeOf(run);
  if (outcome.kind === "thrown") {
    if (outcome.error instanceof AdapterException) return outcome.error.error;
    throw new Error(
      `adapter failed with a raw error instead of AdapterException: ${describeThrown(outcome.error)}`,
    );
  }
  const value = outcome.value as { status?: unknown; error?: unknown } | null;
  if (value !== null && typeof value === "object" && value.status === "failed" && isAdapterError(value.error)) {
    return value.error;
  }
  throw new Error(`expected the adapter to report a failure, it resolved with ${JSON.stringify(outcome.value)}`);
}

export async function expectFailure(
  run: () => Promise<unknown>,
  code: AdapterError["code"],
  provider: string,
): Promise<AdapterError> {
  const error = await adapterErrorFrom(run);
  expect(error.code).toBe(code);
  expect(error.provider).toBe(provider);
  expect(typeof error.message).toBe("string");
  expect(error.message.trim().length).toBeGreaterThan(0);
  return error;
}

// Bad input is the caller's fault, so it must never be retried.
export async function expectInvalidInput(
  adapter: { name: string },
  run: () => Promise<unknown>,
): Promise<AdapterError> {
  const error = await expectFailure(run, "invalid_input", adapter.name);
  expect(error.retryable).toBe(false);
  return error;
}

export function isAdapterError(value: unknown): value is AdapterError {
  if (value === null || typeof value !== "object") return false;
  const error = value as Record<string, unknown>;
  return (
    typeof error.provider === "string" &&
    typeof error.message === "string" &&
    typeof error.retryable === "boolean" &&
    ["auth", "rate_limit", "invalid_input", "unsupported", "transient", "unknown"].includes(
      String(error.code),
    )
  );
}

export function expectIsoTimestamp(value: string): void {
  expect(typeof value).toBe("string");
  expect(Number.isNaN(Date.parse(value))).toBe(false);
}
