export interface PingResult {
  job: "ping";
  ok: true;
  at: string;
}

// Smoke job: proves the route, the CRON_SECRET check and the job runner work end to end.
export async function ping(): Promise<PingResult> {
  return { job: "ping", ok: true, at: new Date().toISOString() };
}
