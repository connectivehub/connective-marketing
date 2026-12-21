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

export type ApprovalFactory = (authorizedActorIds?: string[]) => ApprovalAdapter;

// What one provider's inbound webhook looks like. The events it must turn into are stated
// by the contract itself, with the ids given here.
export interface ApprovalWire {
  actor: string;
  other: string;
  headers: Record<string, string>;
  keep: unknown;
  chooseOption2: unknown;
  unreadable: unknown[];
}

export const FAKE_WIRE: ApprovalWire = {
  actor: AUTHORIZED_ACTOR,
  other: OTHER_ACTOR,
  headers: { "content-type": "application/json" },
  keep: VALID_PAYLOAD,
  chooseOption2: { ...VALID_PAYLOAD, action: "choose", value: "option-2" },
  unreadable: [
    null,
    "not json",
    {},
    { ...VALID_PAYLOAD, action: "explode" },
    { ...VALID_PAYLOAD, kind: "unknown_kind" },
  ],
};

export function runApprovalContract(makeAdapter: ApprovalFactory, wire: ApprovalWire = FAKE_WIRE): void {
  describe("ApprovalAdapter contract", () => {
    useNoNetwork();

    it("exposes a non-empty name (T01b: every adapter exposes readonly name)", () => {
      expectNonEmptyName(makeAdapter());
    });

    it("send returns a messageId (T01b: happy path returns the documented shape)", async () => {
      const result = await makeAdapter([wire.actor]).send(PROMPT);
      expect(typeof result.messageId).toBe("string");
      expect(result.messageId.trim().length).toBeGreaterThan(0);
    });

    it("send rejects an empty prompt text with invalid_input (T01b: invalid input yields AdapterError)", async () => {
      const adapter = makeAdapter([wire.actor]);
      await expectInvalidInput(adapter, () => adapter.send({ ...PROMPT, text: "  " }));
    });

    it("parseInbound turns a valid payload into the documented event (T01b: ApprovalEvent shape)", async () => {
      const event = await makeAdapter([wire.actor]).parseInbound(wire.keep, wire.headers);
      expect(event).toEqual({
        kind: "take_keep_kill",
        refId: "take-1",
        action: "keep",
        actorId: wire.actor,
        at: "2026-01-15T10:00:00.000Z",
      });
    });

    it("parseInbound carries the chosen option value (T01b: ApprovalEvent.value)", async () => {
      const event = await makeAdapter([wire.actor]).parseInbound(wire.chooseOption2, wire.headers);
      expect(event?.action).toBe("choose");
      expect(event?.value).toBe("option-2");
    });

    it("parseInbound returns null, not an error, for a payload it cannot read (T01b: parseInbound returns an event only for a valid payload)", async () => {
      const adapter = makeAdapter([wire.actor]);
      for (const payload of wire.unreadable) {
        await expect(adapter.parseInbound(payload, wire.headers)).resolves.toBeNull();
      }
    });

    it("isAuthorized accepts the configured actor ids only (T01b: isAuthorized is true only for a configured test actor id)", () => {
      const adapter = makeAdapter([wire.actor]);
      expect(adapter.isAuthorized(wire.actor)).toBe(true);
      expect(adapter.isAuthorized(wire.other)).toBe(false);
      expect(adapter.isAuthorized("")).toBe(false);
    });
  });
}
