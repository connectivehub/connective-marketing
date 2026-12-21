import { badStatusRequest, handleStatusGet } from "../../../../lib/status/handle";
import { historyView } from "../../../../lib/status/queries";
import { loadClientBlocklist } from "../../../../lib/status/withheld";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return handleStatusGet(request, "/api/status/history", (store, url) => {
    const query = url.searchParams.get("q");
    if (query === null || query.trim() === "") throw badStatusRequest("q is required");
    return Response.json({ posts: historyView(store, query, loadClientBlocklist()) });
  });
}
