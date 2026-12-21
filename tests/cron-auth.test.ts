import { describe, expect, it } from "vitest";
import { isCronAuthorized } from "../lib/cron-auth";

// Placeholder value only; real secrets live in Vercel environment settings.
const SECRET = "test-cron-secret-placeholder";

describe("isCronAuthorized (SPEC: every job route checks CRON_SECRET)", () => {
  it("accepts the exact secret as a Bearer token", () => {
    expect(isCronAuthorized(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it("rejects a request with no Authorization header", () => {
    expect(isCronAuthorized(null, SECRET)).toBe(false);
  });

  it("rejects a wrong secret of the same length", () => {
    const sameLengthWrong = "x".repeat(SECRET.length);
    expect(isCronAuthorized(`Bearer ${sameLengthWrong}`, SECRET)).toBe(false);
  });

  it("rejects a wrong secret of a different length", () => {
    expect(isCronAuthorized(`Bearer ${SECRET}extra`, SECRET)).toBe(false);
    expect(isCronAuthorized("Bearer short", SECRET)).toBe(false);
  });

  it("rejects a non-Bearer scheme carrying the right secret", () => {
    expect(isCronAuthorized(`Basic ${SECRET}`, SECRET)).toBe(false);
  });

  it("fails closed when CRON_SECRET is unset or empty", () => {
    expect(isCronAuthorized(`Bearer ${SECRET}`, undefined)).toBe(false);
    expect(isCronAuthorized("Bearer ", "")).toBe(false);
    expect(isCronAuthorized("Bearer ", undefined)).toBe(false);
  });
});
