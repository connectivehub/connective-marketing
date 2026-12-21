import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../app/api/jobs/[job]/route";

// Placeholder value only; the real secret is set in Vercel and never in the repo.
const SECRET = "test-cron-secret-placeholder";

function callJob(job: string, authorization?: string) {
  const headers: Record<string, string> = {};
  if (authorization !== undefined) headers.authorization = authorization;
  const request = new Request(`http://localhost/api/jobs/${job}`, { headers });
  return GET(request, { params: Promise.resolve({ job }) });
}

describe("GET /api/jobs/[job] (T01 done-when: 200 with the secret, 401 without)", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", SECRET);
    // Job routes must make no network call in tests.
    vi.stubGlobal("fetch", () => {
      throw new Error("fetch must not be called in job route tests");
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns 200 and runs the job when the secret is presented", async () => {
    const response = await callJob("ping", `Bearer ${SECRET}`);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.job).toBe("ping");
    expect(body.ok).toBe(true);
    expect(Number.isNaN(Date.parse(body.at))).toBe(false);
  });

  it("returns 401 when no secret is presented", async () => {
    const response = await callJob("ping");

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
  });

  it("returns 401 for a wrong secret", async () => {
    const response = await callJob("ping", "Bearer not-the-secret-value");

    expect(response.status).toBe(401);
  });

  it("returns 401 for an unknown job name without the secret, so names are not revealed", async () => {
    const response = await callJob("no-such-job");

    expect(response.status).toBe(401);
  });

  it("returns 404 for an unknown job name with the secret", async () => {
    const response = await callJob("no-such-job", `Bearer ${SECRET}`);

    expect(response.status).toBe(404);
  });

  it("returns 501 for a job SPEC.md schedules but this ticket has not built", async () => {
    const response = await callJob("judge-week", `Bearer ${SECRET}`);

    expect(response.status).toBe(501);
    expect(await response.json()).toEqual({ error: "job not implemented yet", job: "judge-week" });
  });

  it("returns 401 even with a token when CRON_SECRET is unset on the server", async () => {
    vi.stubEnv("CRON_SECRET", "");

    const response = await callJob("ping", "Bearer ");

    expect(response.status).toBe(401);
  });
});
