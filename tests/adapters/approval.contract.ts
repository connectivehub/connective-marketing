import { describe, expect, it } from "vitest";
import type { ApprovalAdapter, ApprovalPrompt } from "../../src/adapters/approval";
import { expectInvalidInput, expectNonEmptyName, useNoNetwork } from "./support";

export const AUTHORIZED_ACTOR = "actor-a";
export const OTHER_ACTOR = "actor-b";

export const PROMPT: ApprovalPrompt = {
  kind: "take_keep_kill",
  refId: "take-1",
  text: "Keep, kill or edit this take?",
  options: [
    { id: "keep", label: "Keep" },
    { id: "kill", label: "Kill" },
  ],
};

// A well-formed inbound payload: every ApprovalEvent field the ticket lists.
export const VALID_PAYLOAD = {
  kind: "take_keep_kill",
  refId: "take-1",
  action: "keep",
  actorId: AUTHORIZED_ACTOR,
  at: "2026-01-15T10:00:00.000Z",
};

const HEADERS = { "content-type": "application/json" };

export type ApprovalFactory = (authorizedActorIds?: string[]) => ApprovalAdapter;

export function runApprovalContract(makeAdapter: ApprovalFactory): void {
  describe("ApprovalAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("send returns a messageId (T01b: happy path returns the documented shape)", async () => {
      const result = await makeAdapter([AUTHORIZED_ACTOR]).send(PROMPT);
      expect(typeof result.messageId).toBe("string");
      expect(result.messageId.trim().length).toBeGreaterThan(0);
    });

    it("send rejects an empty prompt text with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter([AUTHORIZED_ACTOR]);
      await expectInvalidInput(adapter, () => adapter.send({ ...PROMPT, text: "  " }));
    });

    it("parseInbound turns a valid payload into the documented event (T01b: ApprovalEvent shape)", async () => {
      const event = await makeAdapter([AUTHORIZED_ACTOR]).parseInbound(VALID_PAYLOAD, HEADERS);
      expect(event).toEqual({
        kind: "take_keep_kill",
        refId: "take-1",
        action: "keep",
        actorId: AUTHORIZED_ACTOR,
        at: "2026-01-15T10:00:00.000Z",
      });
    });

    it("parseInbound carries the chosen option value (T01b: ApprovalEvent.value)", async () => {
      const event = await makeAdapter([AUTHORIZED_ACTOR]).parseInbound(
        { ...VALID_PAYLOAD, action: "choose", value: "option-2" },
        HEADERS,
      );
      expect(event?.action).toBe("choose");
      expect(event?.value).toBe("option-2");
    });

    it("parseInbound returns null, not an error, for a payload it cannot read (T01b: parseInbound returns an event only for a valid payload)", async () => {
      const adapter = makeAdapter([AUTHORIZED_ACTOR]);
      await expect(adapter.parseInbound(null, HEADERS)).resolves.toBeNull();
      await expect(adapter.parseInbound("not json", HEADERS)).resolves.toBeNull();
      await expect(adapter.parseInbound({}, HEADERS)).resolves.toBeNull();
      await expect(
        adapter.parseInbound({ ...VALID_PAYLOAD, action: "explode" }, HEADERS),
      ).resolves.toBeNull();
      await expect(
        adapter.parseInbound({ ...VALID_PAYLOAD, kind: "unknown_kind" }, HEADERS),
      ).resolves.toBeNull();
    });

    it("isAuthorized accepts the configured actor ids only (T01b: isAuthorized is true only for a configured test actor id)", () => {
      const adapter = makeAdapter([AUTHORIZED_ACTOR]);
      expect(adapter.isAuthorized(AUTHORIZED_ACTOR)).toBe(true);
      expect(adapter.isAuthorized(OTHER_ACTOR)).toBe(false);
      expect(adapter.isAuthorized("")).toBe(false);
    });
  });
}
