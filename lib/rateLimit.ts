const hits = new Map<string, number[]>();

/**
 * Sliding-window limit kept in memory. Best effort only: every serverless instance
 * has its own counts, so this slows abuse down but is not a hard cap.
 */
export function rateLimited(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  const blocked = recent.length >= limit;
  if (!blocked) recent.push(now);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  hits.set(key, recent);
  return blocked;
}

export const clientIp = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
