import type { NextRequest } from 'next/server';

interface WindowEntry {
  timestamps: number[];
}

interface LockEntry {
  failures: number;
  lockedUntil: number;
}

const rateBuckets = new Map<string, WindowEntry>();
const authLocks = new Map<string, LockEntry>();

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0]?.trim() || 'unknown';
  }
  return req.headers.get('x-real-ip') || 'local-client';
}

export function checkSlidingRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const entry = rateBuckets.get(key) || { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, entry);
    return { allowed: false, retryAfterSec };
  }

  entry.timestamps.push(now);
  rateBuckets.set(key, entry);

  // Prevent unbounded memory growth
  if (rateBuckets.size > 1000) {
    const firstKey = rateBuckets.keys().next().value;
    if (firstKey) rateBuckets.delete(firstKey);
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function getAuthLockStatus(ip: string): {
  locked: boolean;
  remainingSeconds: number;
} {
  const rec = authLocks.get(ip);
  const now = Date.now();
  if (rec && rec.lockedUntil > now) {
    return {
      locked: true,
      remainingSeconds: Math.ceil((rec.lockedUntil - now) / 1000),
    };
  }
  return { locked: false, remainingSeconds: 0 };
}

export function recordAuthFailure(ip: string): {
  locked: boolean;
  attemptsLeft: number;
  remainingSeconds: number;
} {
  const now = Date.now();
  const prev = authLocks.get(ip);
  const baseFailures =
    prev && prev.lockedUntil > 0 && prev.lockedUntil <= now ? prev.failures : prev?.failures || 0;
  const nextFailures = baseFailures + 1;

  // 3 failures -> 5 min lock; 6+ failures -> 15 min lock
  if (nextFailures >= 6) {
    const lockMs = 15 * 60 * 1000;
    authLocks.set(ip, { failures: nextFailures, lockedUntil: now + lockMs });
    return { locked: true, attemptsLeft: 0, remainingSeconds: lockMs / 1000 };
  }

  if (nextFailures % 3 === 0) {
    const lockMs = 5 * 60 * 1000;
    authLocks.set(ip, { failures: nextFailures, lockedUntil: now + lockMs });
    return { locked: true, attemptsLeft: 0, remainingSeconds: lockMs / 1000 };
  }

  authLocks.set(ip, { failures: nextFailures, lockedUntil: 0 });
  return {
    locked: false,
    attemptsLeft: 3 - (nextFailures % 3),
    remainingSeconds: 0,
  };
}

export function clearAuthFailures(ip: string): void {
  authLocks.delete(ip);
}
