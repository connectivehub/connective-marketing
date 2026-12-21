export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
}

export interface RateLimiterOptions {
  /** Calls allowed per label inside one window. */
  limit: number;
  windowMs: number;
  now?: () => number;
}

export interface RateLimiter {
  check(label: string): RateLimitDecision;
  reset(): void;
}

/** A fixed-window counter per label. One agent running hot cannot starve another. */
export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const hits = new Map<string, { windowStart: number; count: number }>();
  const now = options.now ?? Date.now;

  return {
    check(label: string): RateLimitDecision {
      const at = now();
      const entry = hits.get(label);
      if (entry === undefined || at - entry.windowStart >= options.windowMs) {
        hits.set(label, { windowStart: at, count: 1 });
        return { allowed: true, retryAfterSeconds: 0 };
      }
      entry.count += 1;
      if (entry.count > options.limit) {
        const remainingMs = entry.windowStart + options.windowMs - at;
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(remainingMs / 1000)) };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    },

    reset(): void {
      hits.clear();
    },
  };
}

export const STATUS_RATE_LIMIT = { limit: 60, windowMs: 60_000 } as const;

const statusLimiter = createRateLimiter(STATUS_RATE_LIMIT);

export function checkStatusRateLimit(label: string): RateLimitDecision {
  return statusLimiter.check(label);
}

export function resetStatusRateLimits(): void {
  statusLimiter.reset();
}
