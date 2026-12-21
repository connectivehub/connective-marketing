"use client";

import { useRef, useState, type FormEvent } from "react";
import type { ApprovalDraftView } from "../../lib/approvals/view";
import {
  FAILED_ACTION_MESSAGE,
  KEY_PROMPT,
  KEY_REFUSED_MESSAGE,
  LIST_FAILED_MESSAGE,
  actionFailureMessage,
  actionSucceededMessage,
  draftsMessage,
  gateDecision,
  identityName,
  type ApprovalAction,
} from "./view";

type LoadState =
  | { kind: "locked" }
  | { kind: "loading" }
  | { kind: "ready"; drafts: ApprovalDraftView[] }
  | { kind: "refused" }
  | { kind: "failed" };

const textStyle = { fontSize: 16, lineHeight: 1.5, color: "#1a1a1a" } as const;

const inputStyle = {
  ...textStyle,
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: "1px solid #767676",
  borderRadius: 6,
  marginTop: 6,
  marginBottom: 12,
} as const;

const buttonStyle = {
  ...textStyle,
  minHeight: 44,
  padding: "10px 18px",
  borderRadius: 6,
  border: "1px solid #1a1a1a",
  background: "#1a1a1a",
  color: "#ffffff",
  cursor: "pointer",
} as const;

const secondaryButtonStyle = {
  ...buttonStyle,
  background: "#ffffff",
  color: "#1a1a1a",
} as const;

const alertStyle = { ...textStyle, color: "#b00020", marginTop: 0 } as const;

/** A disabled button has to look disabled, not just be one. */
function buttonLook(
  style: { background: string; color: string; minHeight: number },
  disabled: boolean,
) {
  return disabled ? { ...style, opacity: 0.55, cursor: "not-allowed" } : style;
}

export default function ApprovalsPage() {
  // The key lives in this tab's memory only: no storage, no cookie.
  const [accessKey, setAccessKey] = useState("");
  const [approver, setApprover] = useState("");
  const [state, setState] = useState<LoadState>({ kind: "locked" });
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const approverRef = useRef<HTMLInputElement>(null);

  async function load(candidate: string) {
    setState({ kind: "loading" });
    setNotice(null);
    try {
      const response = await fetch("/api/approvals", {
        headers: { authorization: `Bearer ${candidate}` },
        cache: "no-store",
      });
      if (response.status === 401) {
        setState({ kind: "refused" });
        return;
      }
      if (!response.ok) {
        setState({ kind: "failed" });
        return;
      }
      const body = (await response.json()) as { drafts?: ApprovalDraftView[] };
      setState({ kind: "ready", drafts: body.drafts ?? [] });
    } catch {
      setState({ kind: "failed" });
    }
  }

  async function decide(draft: ApprovalDraftView, action: ApprovalAction) {
    const gate = gateDecision({ id: draft.id, action, approver });
    if (gate.kind === "notice") {
      setNotice(gate.message);
      approverRef.current?.focus();
      return;
    }
    setBusyId(draft.id);
    setNotice(null);
    try {
      const response = await fetch("/api/approvals", {
        method: "POST",
        headers: {
          authorization: `Bearer ${accessKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify(gate.body),
      });
      if (response.status === 401) {
        setState({ kind: "refused" });
        setNotice(KEY_REFUSED_MESSAGE);
        return;
      }
      if (!response.ok) {
        const body = await response.json().catch(() => undefined);
        setNotice(actionFailureMessage(response.status, body));
        return;
      }
      setState((current) =>
        current.kind === "ready"
          ? { kind: "ready", drafts: current.drafts.filter((item) => item.id !== draft.id) }
          : current,
      );
      setNotice(actionSucceededMessage(action, draft));
    } catch {
      setNotice(FAILED_ACTION_MESSAGE);
    } finally {
      setBusyId(null);
    }
  }

  function submitKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = accessKey.trim();
    if (candidate !== "") void load(candidate);
  }

  if (state.kind !== "ready") {
    return (
      <main style={{ ...textStyle, maxWidth: 640, margin: "0 auto", padding: 16 }}>
        <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>Approvals</h1>
        <p style={{ marginTop: 0 }}>{KEY_PROMPT}</p>
        <form onSubmit={submitKey}>
          <label htmlFor="approvals-key" style={{ fontWeight: 600 }}>
            Approvals key
          </label>
          <input
            id="approvals-key"
            type="password"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={accessKey}
            onChange={(event) => setAccessKey(event.target.value)}
            style={inputStyle}
          />
          {state.kind === "refused" ? (
            <p role="alert" style={alertStyle}>
              {KEY_REFUSED_MESSAGE}
            </p>
          ) : null}
          {state.kind === "failed" ? (
            <p role="alert" style={alertStyle}>
              {LIST_FAILED_MESSAGE}
            </p>
          ) : null}
          <button
            type="submit"
            style={buttonLook(buttonStyle, state.kind === "loading")}
            disabled={state.kind === "loading"}
          >
            {state.kind === "loading" ? "Loading drafts" : "Show drafts"}
          </button>
        </form>
      </main>
    );
  }

  const message = notice ?? draftsMessage(state.drafts.length);

  return (
    <main style={{ ...textStyle, maxWidth: 640, margin: "0 auto", padding: 16 }}>
      <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>Approvals</h1>
      <p style={{ marginTop: 0, color: "#444" }}>
        The key is held in this tab only. Nothing posts until a draft is approved with your
        name on it.
      </p>

      <label htmlFor="approver" style={{ fontWeight: 600 }}>
        Your name, printed on each approved draft
      </label>
      <input
        id="approver"
        type="text"
        autoComplete="off"
        value={approver}
        onChange={(event) => setApprover(event.target.value)}
        style={inputStyle}
      />

      <p role="status" aria-live="polite" style={{ minHeight: 24, margin: "0 0 12px" }}>
        {message}
      </p>

      {state.drafts.map((draft) => {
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
              {identityName(draft.identity)} on {draft.platform}, {draft.format}
            </p>
            <p style={{ margin: "0 0 12px", whiteSpace: "pre-wrap" }}>{draft.body}</p>
            {draft.slides?.map((slide) => (
              <p key={slide.heading} style={{ margin: "0 0 8px", fontSize: 15, color: "#333" }}>
                <strong>{slide.heading}:</strong> {slide.text}
              </p>
            ))}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                style={buttonStyle}
                disabled={busy || approver.trim() === ""}
                onClick={() => void decide(draft, "approve")}
              >
                Approve
              </button>
              <button
                type="button"
                style={secondaryButtonStyle}
                disabled={busy}
                onClick={() => void decide(draft, "reject")}
              >
                Reject
              </button>
            </div>
          </article>
        );
      })}

      <button
        type="button"
        style={secondaryButtonStyle}
        onClick={() => void load(accessKey)}
        disabled={busyId !== null}
      >
        Reload drafts
      </button>
    </main>
  );
}
