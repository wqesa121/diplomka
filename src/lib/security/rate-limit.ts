type RateLimitOptions = {
  key: string;
  limit: number;
  windowMs: number;
};

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
};

type CounterState = {
  count: number;
  resetAt: number;
};

declare global {
  var neuracmsRateLimitStore: Map<string, CounterState> | undefined;
}

const store = global.neuracmsRateLimitStore ?? new Map<string, CounterState>();
if (!global.neuracmsRateLimitStore) {
  global.neuracmsRateLimitStore = store;
}

function nowMs(): number {
  return Date.now();
}

export function getClientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown-ip";
  }

  return headers.get("x-real-ip") || "unknown-ip";
}

export function checkRateLimit({
  key,
  limit,
  windowMs,
}: RateLimitOptions): RateLimitResult {
  const now = nowMs();
  const current = store.get(key);

  if (!current || current.resetAt <= now) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterMs: 0,
    };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: Math.max(0, current.resetAt - now),
    };
  }

  current.count += 1;
  store.set(key, current);

  return {
    allowed: true,
    remaining: Math.max(0, limit - current.count),
    retryAfterMs: 0,
  };
}
