import type { Draft, DraftFormat, DraftStatus, Identity, Platform } from "../schemas/types.ts";

/** What the approvals page shows for one draft waiting on a decision. */
export interface ApprovalDraftView {
  id: string;
  identity: Identity;
  platform: Platform;
  format: DraftFormat;
  body: string;
  slides?: { heading: string; text: string }[];
  status: DraftStatus;
  approved_by?: string;
  approved_at?: string;
}

export function approvalDraftView(draft: Draft): ApprovalDraftView {
  return {
    id: draft.id,
    identity: draft.identity,
    platform: draft.platform,
    format: draft.format,
    body: draft.body,
    ...(draft.slides === undefined
      ? {}
      : { slides: draft.slides.map((slide) => ({ heading: slide.heading, text: slide.text })) }),
    status: draft.status,
    ...(draft.approved_by === undefined ? {} : { approved_by: draft.approved_by }),
    ...(draft.approved_at === undefined ? {} : { approved_at: draft.approved_at }),
  };
}
