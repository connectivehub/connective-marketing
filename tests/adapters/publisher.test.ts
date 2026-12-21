import { describe, expect, it } from "vitest";
import { FakePublisherAdapter } from "../../src/adapters/providers/fake/publisher";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { publishRequest, runPublisherContract } from "./publisher.contract";

runPublisherContract(() => new FakePublisherAdapter());

describe("fake publisher (T01b: fake implementations)", () => {
  useNoNetwork();

  it("keeps the drafted text and media in the substack handoff (T01b: fake publisher)", async () => {
    const media = [{ url: "memory://drafts/post-9/slide-1.png", mime: "image/png", kind: "image" as const }];
    const result = await new FakePublisherAdapter().schedule(
      publishRequest({ platform: "substack", text: "The article body.", media }),
    );
    expect(result).toMatchObject({ status: "manual_required", handoff: { text: "The article body.", media } });
    if (result.status !== "manual_required") return;
    expect(result.reason).toContain("no publish API");
  });

  it("never reuses a providerPostId after a cancel (T01b: idempotency where the interface implies it)", async () => {
    const adapter = new FakePublisherAdapter();
    const first = await adapter.schedule(publishRequest({ idempotencyKey: "idem-a" }));
    const second = await adapter.schedule(publishRequest({ idempotencyKey: "idem-b" }));
    if (first.status !== "scheduled" || second.status !== "scheduled") throw new Error("expected scheduled");
    await adapter.cancel(first.providerPostId);
    const third = await adapter.schedule(publishRequest({ idempotencyKey: "idem-c" }));
    if (third.status !== "scheduled") throw new Error("expected scheduled");
    expect(third.providerPostId).not.toBe(second.providerPostId);
    expect(await adapter.status(second.providerPostId)).toBe("scheduled");
  });

  it("counts queued posts per channel (T01b: PublisherAdapter.queueDepth)", async () => {
    const adapter = new FakePublisherAdapter();
    await adapter.schedule(publishRequest({ channelId: "channel-a", idempotencyKey: "idem-1" }));
    await adapter.schedule(publishRequest({ channelId: "channel-a", idempotencyKey: "idem-2" }));
    await adapter.schedule(publishRequest({ channelId: "channel-b", idempotencyKey: "idem-3" }));
    expect(await adapter.queueDepth()).toEqual([
      { channelId: "channel-a", scheduled: 2 },
      { channelId: "channel-b", scheduled: 1 },
    ]);
  });

  it("records every capability, schedule, status and cancel call (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakePublisherAdapter();
    adapter.capabilities();
    const result = await adapter.schedule(publishRequest({ idempotencyKey: "idem-log" }));
    if (result.status !== "scheduled") throw new Error("expected scheduled");
    await adapter.status(result.providerPostId);
    await adapter.cancel(result.providerPostId);
    await adapter.queueDepth();
    expect(adapter.calls.map((call) => call.method)).toEqual([
      "capabilities",
      "schedule",
      "status",
      "cancel",
      "queueDepth",
    ]);
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakePublisherAdapter();
    adapter.failWith = { provider: "fake", code: "rate_limit", message: "buffer is busy", retryable: true };
    const error = await adapterErrorFrom(() => adapter.schedule(publishRequest()));
    expect(error.code).toBe("rate_limit");
    expect(error.retryable).toBe(true);
  });
});
