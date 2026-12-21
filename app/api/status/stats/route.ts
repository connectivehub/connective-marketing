import { badStatusRequest, handleStatusGet } from "../../../../lib/status/handle";
import { statsView } from "../../../../lib/status/queries";
import { loadClientBlocklist } from "../../../../lib/status/withheld";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return handleStatusGet(request, "/api/status/stats", (store, url) => {
    const since = url.searchParams.get("since");
    if (since !== null && since !== "" && Number.isNaN(Date.parse(since))) {
      throw badStatusRequest("since must be a date");
    }
    const body = statsView(store, {
      since: since === null || since === "" ? undefined : since,
      blocklist: loadClientBlocklist(),
    });
    return Response.json(body);
  });
}
