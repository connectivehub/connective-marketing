import { describe, expect, it } from "vitest";
import { FakeApprovalAdapter } from "../../src/adapters/providers/fake/approval";
import type { MediaRef } from "../../src/adapters/types";
import { adapterErrorFrom, useNoNetwork } from "./support";
import { AUTHORIZED_ACTOR, OTHER_ACTOR, PROMPT, VALID_PAYLOAD, runApprovalContract } from "./approval.contract";

runApprovalContract((authorizedActorIds) => new FakeApprovalAdapter(authorizedActorIds));

const VOICE: MediaRef = { url: "memory://audio/answer.mp3", mime: "audio/mpeg", kind: "audio" };

describe("fake approval adapter (T01b: fake implementations)", () => {
  useNoNetwork();

  it("carries the voice note of a voice answer (T01b: ApprovalEvent.voice)", async () => {
    const event = await new FakeApprovalAdapter([AUTHORIZED_ACTOR]).parseInbound(
      { ...VALID_PAYLOAD, action: "voice_answer", voice: VOICE },
      {},
    );
    expect(event?.voice).toEqual(VOICE);
  });

  it("rejects a payload whose voice note is not a MediaRef (T01b: parseInbound returns an event only for a valid payload)", async () => {
    const adapter = new FakeApprovalAdapter([AUTHORIZED_ACTOR]);
    await expect(
      adapter.parseInbound({ ...VALID_PAYLOAD, action: "voice_answer", voice: { url: 1 } }, {}),
    ).resolves.toBeNull();
  });

  it("authorizes every configured actor and nobody else (T01b: fake approval)", () => {
    const adapter = new FakeApprovalAdapter([AUTHORIZED_ACTOR, OTHER_ACTOR]);
    expect(adapter.isAuthorized(AUTHORIZED_ACTOR)).toBe(true);
    expect(adapter.isAuthorized(OTHER_ACTOR)).toBe(true);
    expect(adapter.isAuthorized("actor-c")).toBe(false);
  });

  it("numbers sent messages from one (T01b: deterministic)", async () => {
    const adapter = new FakeApprovalAdapter([AUTHORIZED_ACTOR]);
    expect(await adapter.send(PROMPT)).toEqual({ messageId: "fake-message-1" });
    expect(await adapter.send(PROMPT)).toEqual({ messageId: "fake-message-2" });
  });

  it("records every send, parseInbound and isAuthorized call (T01b: records its calls so tests can assert on them)", async () => {
    const adapter = new FakeApprovalAdapter([AUTHORIZED_ACTOR]);
    await adapter.send(PROMPT);
    await adapter.parseInbound(VALID_PAYLOAD, {});
    adapter.isAuthorized(AUTHORIZED_ACTOR);
    expect(adapter.calls.map((call) => call.method)).toEqual(["send", "parseInbound", "isAuthorized"]);
  });

  it("fails with the seeded AdapterError and keeps its retryable flag (T01b: can be told to fail with a given AdapterError)", async () => {
    const adapter = new FakeApprovalAdapter([AUTHORIZED_ACTOR]);
    adapter.failWith = { provider: "fake", code: "auth", message: "bad bot token", retryable: false };
    const error = await adapterErrorFrom(() => adapter.send(PROMPT));
    expect(error.code).toBe("auth");
    expect(error.retryable).toBe(false);
  });
});
