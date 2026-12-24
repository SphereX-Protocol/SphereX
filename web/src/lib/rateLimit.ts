import type { NextRequest } from "next/server";

interface BucketState {
  hits: number[];
}

const BUCKETS = new Map<string, BucketState>();
const MAX_BUCKETS = 2000;

function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return "local";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
}

/**
 * Lightweight sliding-window per-IP rate limiter for API routes.
 * Note: For multi-region strict quotas on Cloudflare, pair with Cloudflare WAF Rate Limiting rules.
 */
export function checkRateLimit(
  req: NextRequest,
  bucket: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const key = `${bucket}:${getClientIp(req)}`;

  if (BUCKETS.size > MAX_BUCKETS) {
    const firstKey = BUCKETS.keys().next().value;
    if (firstKey) BUCKETS.delete(firstKey);
  }

  const current = BUCKETS.get(key) ?? { hits: [] };
  const active = current.hits.filter((t) => now - t < windowMs);

  if (active.length >= limit) {
    const oldest = active[0] ?? now;
    BUCKETS.set(key, { hits: active });
    return {
      allowed: false,
      remaining: 0,
      resetMs: Math.max(0, windowMs - (now - oldest)),
    };
  }

  active.push(now);
  BUCKETS.set(key, { hits: active });
  return {
    allowed: true,
    remaining: Math.max(0, limit - active.length),
    resetMs: windowMs,
  };
}
