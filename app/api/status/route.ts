import { overview } from "../../../lib/status/queries";
import { handleStatusGet } from "../../../lib/status/handle";
import { loadClientBlocklist } from "../../../lib/status/withheld";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return handleStatusGet(request, "/api/status", (store) =>
    Response.json(overview(store, new Date(), loadClientBlocklist())),
  );
}
