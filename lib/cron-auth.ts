import { timingSafeEqual } from "node:crypto";

// Vercel Cron sends "Authorization: Bearer <CRON_SECRET>" on each scheduled call.
// Fails closed: an unset or empty secret authorizes nothing.
export function isCronAuthorized(
  authorizationHeader: string | null,
  cronSecret: string | undefined,
): boolean {
  if (!cronSecret || !authorizationHeader) return false;

  const prefix = "Bearer ";
  if (!authorizationHeader.startsWith(prefix)) return false;

  const presented = Buffer.from(authorizationHeader.slice(prefix.length));
  const expected = Buffer.from(cronSecret);
  // timingSafeEqual throws on a length mismatch, so compare lengths first.
  if (presented.length !== expected.length) return false;
  return timingSafeEqual(presented, expected);
}
