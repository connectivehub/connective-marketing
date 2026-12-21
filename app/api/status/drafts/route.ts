import { DRAFT_STATUSES, IDENTITIES } from "../../../../lib/schemas/types.ts";
import { handleStatusGet, requireChoice } from "../../../../lib/status/handle";
import { draftsView } from "../../../../lib/status/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return handleStatusGet(request, "/api/status/drafts", (store, url) => {
    const status = requireChoice(url.searchParams.get("status"), DRAFT_STATUSES, "status");
    const identity = requireChoice(url.searchParams.get("identity"), IDENTITIES, "identity");
    return Response.json({ drafts: draftsView(store, { status, identity }) });
  });
}
