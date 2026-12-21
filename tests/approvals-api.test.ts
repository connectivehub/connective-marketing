import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../app/api/approvals/route";
import type { Draft } from "../lib/schemas/types.ts";
import { createStore, getStore, setStore, type RecordStore } from "../lib/store";

// Placeholder value only; the real key lives in Vercel environment settings.
const APPROVALS_SECRET = "test-approvals-key-placeholder";

// Fixtures are invented. Each draft starts in one of the statuses T14 decides on.
const DRAFTS: Draft[] = [
  { id: "draft-a", take_id: "take-a", identity: "leon", platform: "linkedin", format: "text", body: "A draft waiting on a decision.", ai_label_required: false, status: "draft" },
  { id: "draft-b", take_id: "take-b", identity: "leon", platform: "x", format: "text", body: "A second draft waiting.", ai_label_required: false, status: "draft" },
  { id: "draft-c", take_id: "take-c", identity: "connective_labs", platform: "threads", format: "text", body: "Already approved.", ai_label_required: false, status: "approved", approved_by: "Leon", approved_at: "2026-12-20T09:00:00.000Z" },
  { id: "draft-d", take_id: "take-d", identity: "leon", platform: "linkedin", format: "text", body: "Already scheduled.", ai_label_required: false, status: "scheduled", approved_by: "Leon", approved_at: "2026-12-19T09:00:00.000Z", scheduled_for: "2026-12-22T10:00:00.000Z", scheduler_post_id: "scheduler-placeholder" },
  { id: "draft-e", take_id: "take-e", identity: "tk_ong", platform: "instagram", format: "text", body: "Already posted.", ai_label_required: true, status: "posted", approved_by: "Leon", approved_at: "2026-12-18T09:00:00.000Z" },
  { id: "draft-f", take_id: "take-f", identity: "leon", platform: "x", format: "text", body: "Already refused.", ai_label_required: false, status: "rejected" },
];

function seedStore(drafts: Draft[] = DRAFTS): RecordStore {
  // A fresh copy each time, so one test's decision cannot leak into the next.
  const store = createStore({ drafts: structuredClone(drafts) });
  setStore(store);
  return store;
}

function getDrafts(authorization?: string): Promise<Response> {
  const headers: Record<string, string> = {};
  if (authorization !== undefined) headers.authorization = authorization;
  return GET(new Request("http://localhost/api/approvals", { headers }));
}

function postDecision(body: unknown, authorization?: string): Promise<Response> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (authorization !== undefined) headers.authorization = authorization;
  return POST(
    new Request("http://localhost/api/approvals", {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

function snapshot(): Draft[] {
  return structuredClone(getStore().drafts);
}

describe("T14 approvals API: approve and reject update the draft status", () => {
  beforeEach(() => {
    vi.stubEnv("APPROVALS_SECRET", APPROVALS_SECRET);
    seedStore();
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("approve sets status approved with the approver and a timestamp", async () => {
    const before = Date.now();
    const response = await postDecision(
      { id: "draft-a", action: "approve", approved_by: "Leon" },
      `Bearer ${APPROVALS_SECRET}`,
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.draft).toEqual({
      id: "draft-a",
      identity: "leon",
      platform: "linkedin",
      format: "text",
      body: "A draft waiting on a decision.",
      status: "approved",
      approved_by: "Leon",
      approved_at: expect.any(String),
    });
    expect(Date.parse(body.draft.approved_at)).toBeGreaterThanOrEqual(before - 1000);
  });

  it("approve leaves every other draft exactly as it was", async () => {
    const store = seedStore();
    const othersBefore = structuredClone(store.drafts.filter((draft) => draft.id !== "draft-a"));

    await postDecision(
      { id: "draft-a", action: "approve", approved_by: "Leon" },
      `Bearer ${APPROVALS_SECRET}`,
    );

    expect(store.drafts.filter((draft) => draft.id !== "draft-a")).toEqual(othersBefore);
  });

  it("reject sets status rejected and records no approver", async () => {
    const store = seedStore();

    const response = await postDecision(
      { id: "draft-a", action: "reject" },
      `Bearer ${APPROVALS_SECRET}`,
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.draft.status).toBe("rejected");
    expect(body.draft.approved_by).toBeUndefined();
    expect(store.drafts.find((draft) => draft.id === "draft-a")?.approved_by).toBeUndefined();
  });

  it("refuses an approval with no approver and leaves the draft a draft", async () => {
    const store = seedStore();

    const response = await postDecision(
      { id: "draft-a", action: "approve" },
      `Bearer ${APPROVALS_SECRET}`,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "approved_by is required to approve" });
    expect(store.drafts.find((draft) => draft.id === "draft-a")).toMatchObject({
      status: "draft",
    });
  });

  it("refuses a blank approver and leaves the draft a draft", async () => {
    const store = seedStore();

    const response = await postDecision(
      { id: "draft-a", action: "approve", approved_by: "   " },
      `Bearer ${APPROVALS_SECRET}`,
    );

    expect(response.status).toBe(400);
    expect(store.drafts.find((draft) => draft.id === "draft-a")?.status).toBe("draft");
    expect(store.drafts.find((draft) => draft.id === "draft-a")?.approved_by).toBeUndefined();
  });

  it("refuses a draft that is no longer in status draft and leaves it untouched", async () => {
    for (const id of ["draft-c", "draft-d", "draft-e", "draft-f"]) {
      const store = seedStore();
      const before = structuredClone(store.drafts.find((draft) => draft.id === id));

      const response = await postDecision(
        { id, action: "approve", approved_by: "Leon" },
        `Bearer ${APPROVALS_SECRET}`,
      );

      expect(response.status, `${id} must be refused`).toBe(409);
      expect(store.drafts.find((draft) => draft.id === id)).toEqual(before);
    }
  });

  it("returns 404 for an unknown draft and changes nothing", async () => {
    const before = snapshot();

    const response = await postDecision(
      { id: "draft-missing", action: "approve", approved_by: "Leon" },
      `Bearer ${APPROVALS_SECRET}`,
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "no such draft" });
    expect(snapshot()).toEqual(before);
  });

  it("refuses an unknown action", async () => {
    const response = await postDecision(
      { id: "draft-a", action: "publish", approved_by: "Leon" },
      `Bearer ${APPROVALS_SECRET}`,
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "action must be approve or reject" });
  });

  it("lists only the drafts waiting on a decision", async () => {
    const response = await getDrafts(`Bearer ${APPROVALS_SECRET}`);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.drafts.map((draft: Draft) => draft.id)).toEqual(["draft-a", "draft-b"]);
    expect(body.drafts[0].status).toBe("draft");
  });

  it("drops a decided draft from the list the page reads next", async () => {
    await postDecision(
      { id: "draft-a", action: "approve", approved_by: "Leon" },
      `Bearer ${APPROVALS_SECRET}`,
    );

    const body = await (await getDrafts(`Bearer ${APPROVALS_SECRET}`)).json();
    expect(body.drafts.map((draft: Draft) => draft.id)).toEqual(["draft-b"]);
  });
});

describe("T14 approvals API fails closed: every read and write of drafts needs the key", () => {
  beforeEach(() => {
    vi.stubEnv("APPROVALS_SECRET", APPROVALS_SECRET);
    seedStore();
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("refuses a read with no key", async () => {
    const response = await getDrafts();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
  });

  it("refuses a read with a wrong key", async () => {
    const response = await getDrafts("Bearer not-the-key");

    expect(response.status).toBe(401);
  });

  it("refuses a write with no key and leaves the draft a draft", async () => {
    const store = seedStore();

    const response = await postDecision({ id: "draft-a", action: "approve", approved_by: "Leon" });

    expect(response.status).toBe(401);
    expect(store.drafts.find((draft) => draft.id === "draft-a")?.status).toBe("draft");
  });

  it("refuses a write with a wrong key and changes nothing", async () => {
    const before = snapshot();

    const response = await postDecision(
      { id: "draft-a", action: "approve", approved_by: "Leon" },
      `Bearer wrong-key-of-a-different-length`,
    );

    expect(response.status).toBe(401);
    expect(snapshot()).toEqual(before);
  });

  it("refuses a non-Bearer scheme carrying the right key", async () => {
    const response = await getDrafts(`Basic ${APPROVALS_SECRET}`);

    expect(response.status).toBe(401);
  });

  it("refuses everything when APPROVALS_SECRET is unset", async () => {
    vi.stubEnv("APPROVALS_SECRET", "");

    expect((await getDrafts("Bearer ")).status).toBe(401);
    expect(
      (await postDecision({ id: "draft-a", action: "approve", approved_by: "Leon" }, "Bearer "))
        .status,
    ).toBe(401);
    expect(
      (await postDecision(
        { id: "draft-a", action: "approve", approved_by: "Leon" },
        `Bearer ${APPROVALS_SECRET}`,
      )).status,
    ).toBe(401);
  });
});
