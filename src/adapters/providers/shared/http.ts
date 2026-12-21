import { AdapterException, type AdapterError } from "../../types";

export type Fetch = typeof fetch;

const DEFAULT_TIMEOUT_MS = 60_000;

export function vendorError(
  provider: string,
  code: AdapterError["code"],
  message: string,
): AdapterException {
  const retryable = code === "rate_limit" || code === "transient";
  return new AdapterException({ provider, code, message, retryable });
}

function codeForStatus(status: number): AdapterError["code"] {
  if (status === 401 || status === 403) return "auth";
  if (status === 429) return "rate_limit";
  if (status === 408 || status >= 500) return "transient";
  if (status === 400 || status === 404 || status === 413 || status === 422) return "invalid_input";
  return "unknown";
}

export interface VendorRequest {
  provider: string;
  url: string;
  init?: RequestInit;
  /** Read at call time when unset, so a test can stub the global. */
  fetch?: Fetch;
  timeoutMs?: number;
  /** An error status whose body the caller reads itself instead of getting an exception. */
  allowStatus?: number;
}

export interface VendorReply {
  status: number;
  contentType: string;
  body: Uint8Array;
}

// Error messages carry the provider and the status only. A request URL or a raw vendor error
// can hold a key (Telegram puts its token in the path), so neither is ever passed on.
export async function callVendor(request: VendorRequest): Promise<VendorReply> {
  const { provider } = request;
  const send = request.fetch ?? fetch;
  const signal = AbortSignal.timeout(request.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  let response: Response;
  let body: Uint8Array;
  try {
    response = await send(request.url, { ...request.init, signal });
    body = new Uint8Array(await response.arrayBuffer());
  } catch {
    throw vendorError(provider, "transient", `${provider} request did not complete`);
  }
  if (!response.ok && response.status !== request.allowStatus) {
    throw vendorError(
      provider,
      codeForStatus(response.status),
      `${provider} request failed with HTTP ${response.status}`,
    );
  }
  const contentType = response.headers.get("content-type") ?? "";
  return { status: response.status, contentType, body };
}

export function readJson(provider: string, reply: VendorReply): unknown {
  try {
    return JSON.parse(new TextDecoder().decode(reply.body));
  } catch {
    throw vendorError(provider, "unknown", `${provider} returned a response that is not JSON`);
  }
}
