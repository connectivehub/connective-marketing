import { timingSafeEqual } from "node:crypto";

// Shared Bearer-token check for the pages and APIs that are not job routes.
// Fails closed: an unset or empty expected token authorizes nothing, and the
// comparison takes the same time whatever the presented token is.
export function isBearerAuthorized(
  authorizationHeader: string | null,
  expected: string | undefined,
): boolean {
  if (!expected || !authorizationHeader) return false;

  const prefix = "Bearer ";
  if (!authorizationHeader.startsWith(prefix)) return false;

  const presented = Buffer.from(authorizationHeader.slice(prefix.length));
  const wanted = Buffer.from(expected);
  // timingSafeEqual throws on a length mismatch, so compare lengths first.
  if (presented.length !== wanted.length) return false;
  return timingSafeEqual(presented, wanted);
}
