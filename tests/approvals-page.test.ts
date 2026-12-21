import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as approvalsLayout from "../app/approvals/layout";
import ApprovalsPage from "../app/approvals/page";
import {
  FAILED_ACTION_MESSAGE,
  KEY_PROMPT,
  KEY_REFUSED_MESSAGE,
  NO_DRAFTS_MESSAGE,
  STALE_ACTION_MESSAGE,
  actionFailureMessage,
  actionSucceededMessage,
  draftsMessage,
  gateDecision,
} from "../app/approvals/view";

// The page is a tab-only surface: it starts locked, asking for the key, and
// shows one clear message for each way a decision can go wrong.

describe("T14 approvals page: key prompt and phone layout", () => {
  it("renders locked, asking for the key, with no decision buttons", () => {
    const html = renderToStaticMarkup(createElement(ApprovalsPage));

    expect(html).toContain("Approvals key");
    expect(html).toContain(KEY_PROMPT);
    expect(html).not.toContain(">Approve<");
    expect(html).not.toContain(">Reject<");
  });

  it("asks the browser for the device width so the list fits a phone", () => {
    expect(approvalsLayout.viewport).toEqual({ width: "device-width", initialScale: 1 });
  });
});

describe("T14 approvals page: a clear message for each empty or failed state", () => {
  it("says so when there are no drafts and stays quiet otherwise", () => {
    expect(draftsMessage(0)).toBe(NO_DRAFTS_MESSAGE);
    expect(draftsMessage(1)).toBeNull();
  });

  it("says the key was refused on a 401", () => {
    expect(actionFailureMessage(401, { error: "unauthorized" })).toBe(KEY_REFUSED_MESSAGE);
  });

  it("says the draft already has a decision on a 409 from another device", () => {
    expect(actionFailureMessage(409, { error: "only a draft can be approved or rejected" })).toBe(
      STALE_ACTION_MESSAGE,
    );
  });

  it("passes on the server's refusal when the request itself was wrong", () => {
    expect(actionFailureMessage(400, { error: "approved_by is required to approve" })).toBe(
      "approved_by is required to approve",
    );
  });

  it("says nothing changed when the action fails for any other reason", () => {
    expect(actionFailureMessage(500, undefined)).toBe(FAILED_ACTION_MESSAGE);
    expect(actionFailureMessage(404, "not json")).toBe(FAILED_ACTION_MESSAGE);
  });

  it("confirms which draft was decided", () => {
    expect(actionSucceededMessage("approve", { identity: "tk_ong", platform: "instagram" })).toBe(
      "Approved the instagram draft for TK Ong.",
    );
    expect(actionSucceededMessage("reject", { identity: "connective_labs", platform: "x" })).toBe(
      "Rejected the x draft for Connective Labs.",
    );
  });

  it("sends a named approval and sends a rejection without one", () => {
    expect(gateDecision({ id: "draft-a", action: "approve", approver: " Leon " })).toEqual({
      kind: "send",
      body: { id: "draft-a", action: "approve", approved_by: " Leon " },
    });
    expect(gateDecision({ id: "draft-b", action: "reject", approver: "" })).toEqual({
      kind: "send",
      body: { id: "draft-b", action: "reject", approved_by: "" },
    });
  });

  it("stops a blank-name approval with a message and moves focus to the name field", () => {
    expect(gateDecision({ id: "draft-a", action: "approve", approver: "   " })).toEqual({
      kind: "notice",
      message: "Enter your name before approving a draft.",
      focus: "approver",
    });
  });
});
