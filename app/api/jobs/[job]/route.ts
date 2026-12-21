import { isCronAuthorized } from "../../../../lib/cron-auth";
import { lookupJob } from "../../../../jobs";

// Vercel Cron calls job routes with GET. No other method is exported, so Next answers 405.
export async function GET(
  request: Request,
  context: { params: Promise<{ job: string }> },
): Promise<Response> {
  const authorized = isCronAuthorized(
    request.headers.get("authorization"),
    process.env.CRON_SECRET,
  );
  if (!authorized) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { job } = await context.params;
  const lookup = lookupJob(job);
  if (lookup.kind === "unknown") {
    return Response.json({ error: "unknown job" }, { status: 404 });
  }
  if (lookup.kind === "planned") {
    return Response.json({ error: "job not implemented yet", job }, { status: 501 });
  }

  const result = await lookup.run();
  return Response.json(result, { status: 200 });
}
