import { handleStatusGet } from "../../../../lib/status/handle";
import { queueView } from "../../../../lib/status/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return handleStatusGet(request, "/api/status/queue", (store) =>
    Response.json(queueView(store, new Date())),
  );
}
