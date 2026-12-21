export type Platform =
  | "linkedin"
  | "x"
  | "instagram"
  | "threads"
  | "facebook"
  | "youtube_shorts"
  | "substack"
  | "substack_notes";

export type Persona = "leon" | "connective_labs" | "tk_ong" | "groundlevel";

export interface MediaRef {
  url: string;
  mime: string;
  kind: "image" | "video" | "audio";
  bytes?: number;
}

export interface AdapterError {
  provider: string;
  code: "auth" | "rate_limit" | "invalid_input" | "unsupported" | "transient" | "unknown";
  message: string;
  retryable: boolean;
}

// Typed wrapper so a caller can `throw` an AdapterError and still catch it by type.
// Adapters never let a vendor-specific error escape: they reject with this instead.
export class AdapterException extends Error {
  readonly error: AdapterError;

  constructor(error: AdapterError) {
    super(error.message);
    this.name = "AdapterException";
    this.error = error;
  }
}
