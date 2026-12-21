import { decideDraft, type ApprovalAction } from "../../../lib/approvals/decide";
import { approvalDraftView } from "../../../lib/approvals/view";
import { isBearerAuthorized } from "../../../lib/bearer-auth";
import { getStore } from "../../../lib/store";

// The approvals surface is a write route, so it fails closed: every read and
// write of drafts needs "Authorization: Bearer <APPROVALS_SECRET>", and an
// unset secret authorizes nothing.

function unauthorized(): Response {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}

function authorized(request: Request): boolean {
  return isBearerAuthorized(
    request.headers.get("authorization"),
    process.env.APPROVALS_SECRET,
  );
}

export async function GET(request: Request): Promise<Response> {
  if (!authorized(request)) return unauthorized();

  const drafts = getStore()
    .drafts.filter((draft) => draft.status === "draft")
    .sort((left, right) => left.id.localeCompare(right.id))
    .map(approvalDraftView);

  return Response.json({ drafts });
}

export async function POST(request: Request): Promise<Response> {
  if (!authorized(request)) return unauthorized();

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "expected a JSON body" }, { status: 400 });
  }
  if (typeof payload !== "object" || payload === null) {
    return Response.json({ error: "expected a JSON object" }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (id === "") return Response.json({ error: "id is required" }, { status: 400 });

  const action = body.action;
  if (action !== "approve" && action !== "reject") {
    return Response.json({ error: "action must be approve or reject" }, { status: 400 });
  }
  if (body.approved_by !== undefined && typeof body.approved_by !== "string") {
    return Response.json({ error: "approved_by must be a string" }, { status: 400 });
  }

  const result = decideDraft(getStore(), {
    id,
    action: action as ApprovalAction,
    approvedBy: typeof body.approved_by === "string" ? body.approved_by : undefined,
    now: new Date().toISOString(),
  });

  switch (result.kind) {
    case "updated":
      console.log(`approvals ${action} ${result.draft.id} -> ${result.draft.status}`);
      return Response.json({ draft: approvalDraftView(result.draft) }, { status: 200 });
    case "unknown_draft":
      return Response.json({ error: "no such draft" }, { status: 404 });
    case "missing_approver":
      return Response.json(
        { error: "approved_by is required to approve" },
        { status: 400 },
      );
    case "not_draft":
      return Response.json(
        {
          error: "only a draft can be approved or rejected",
          status: result.status,
        },
        { status: 409 },
      );
  }
}
