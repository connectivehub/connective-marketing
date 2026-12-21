"use client";

import type { ApprovalDraftView } from "../../lib/approvals/view";
import { buttonLook, buttonStyle, hintStyle, secondaryButtonStyle } from "./styles";
import { identityName, platformName, type ApprovalAction } from "./view";

export interface DraftListProps {
  drafts: ApprovalDraftView[];
  /** The name typed above the list. Approval needs it, but it never disables a button. */
  approver: string;
  busyId: string | null;
  onDecide: (draft: ApprovalDraftView, action: ApprovalAction) => void;
}

/** The drafts waiting on a decision. Buttons stay live; the action gate asks for a name. */
export function DraftList({ drafts, approver, busyId, onDecide }: DraftListProps) {
  const named = approver.trim() !== "";

  return (
    <>
      {drafts.map((draft) => {
        const busy = busyId === draft.id;
        return (
          <article
            key={draft.id}
            style={{
              border: "1px solid #c8c8c8",
              borderRadius: 8,
              padding: 12,
              marginBottom: 12,
            }}
          >
            <p style={{ margin: "0 0 8px", fontSize: 14, color: "#555" }}>
              {identityName(draft.identity)} on {platformName(draft.platform)}, {draft.format}
            </p>
            <p style={{ margin: "0 0 12px", whiteSpace: "pre-wrap" }}>{draft.body}</p>
            {draft.slides?.map((slide, slideIndex) => (
              <p
                key={`${draft.id}-slide-${slideIndex}`}
                style={{ margin: "0 0 8px", fontSize: 15, color: "#333" }}
              >
                <strong>{slide.heading}:</strong> {slide.text}
              </p>
            ))}
            {named ? null : <p style={hintStyle}>Approving asks for your name above.</p>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                style={buttonLook(buttonStyle, busy)}
                disabled={busy}
                onClick={() => onDecide(draft, "approve")}
              >
                Approve
              </button>
              <button
                type="button"
                style={buttonLook(secondaryButtonStyle, busy)}
                disabled={busy}
                onClick={() => onDecide(draft, "reject")}
              >
                Reject
              </button>
            </div>
          </article>
        );
      })}
    </>
  );
}
