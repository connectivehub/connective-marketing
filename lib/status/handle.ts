import { getStore, type RecordStore } from "../store";
import { keyForAuthorization, parseStatusApiKeys } from "./keys.ts";
import { checkStatusRateLimit } from "./rate-limit.ts";

/** A request the caller can fix, answered as 400. */
export class StatusRequestError extends Error {}

export function badStatusRequest(message: string): StatusRequestError {
  return new StatusRequestError(message);
}

export function requireChoice<T extends string>(
  value: string | null,
  allowed: readonly T[],
  name: string,
): T | undefined {
  if (value === null || value === "") return undefined;
  if (!(allowed as readonly string[]).includes(value)) {
    throw badStatusRequest(`${name} must be one of: ${allowed.join(", ")}`);
  }
  return value as T;
}

/** Logs the route, the key's label and the status. Never the key or its value. */
export function logStatusCall(route: string, label: string, status: number): void {
  console.log(`status api ${route} ${label} ${status}`);
}

/**
 * The one entry point every status GET route uses: authenticate the key, meter
 * it, run the view and log the call under the key's label.
 */
export function handleStatusGet(
  request: Request,
  route: string,
  build: (store: RecordStore, url: URL) => Response,
): Response {
  const authorization = request.headers.get("authorization");
  const key = keyForAuthorization(authorization, parseStatusApiKeys(process.env.STATUS_API_KEYS));
  if (key === undefined) {
    logStatusCall(route, "unauthenticated", 401);
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const limit = checkStatusRateLimit(key.label);
  if (!limit.allowed) {
    logStatusCall(route, key.label, 429);
    return Response.json(
      { error: "rate limited", retry_after_seconds: limit.retryAfterSeconds },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } },
    );
  }

  let response: Response;
  try {
    response = build(getStore(), new URL(request.url));
  } catch (error) {
    if (!(error instanceof StatusRequestError)) throw error;
    response = Response.json({ error: error.message }, { status: 400 });
  }

  logStatusCall(route, key.label, response.status);
  return response;
}
