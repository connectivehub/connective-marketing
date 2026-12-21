import { TAKE_STATUSES } from "../../../../lib/schemas/types.ts";
import { handleStatusGet, requireChoice } from "../../../../lib/status/handle";
import { takesView } from "../../../../lib/status/queries";
import { loadClientBlocklist } from "../../../../lib/status/withheld";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return handleStatusGet(request, "/api/status/takes", (store, url) => {
    const status = requireChoice(url.searchParams.get("status"), TAKE_STATUSES, "status");
    const takes = takesView(store, { status, blocklist: loadClientBlocklist() });
    return Response.json({ takes });
  });
}
