import { db } from './db.js';
import { logError } from './log.js';

export const DEFAULT_WINDOW_MS = 10 * 60 * 1000;
export const RATE_LIMIT_COLLECTION = 'rate_limits';

export class RateLimitError extends Error {
  constructor(message = 'Service temporarily unavailable. Please try again.') {
    super(message);
    this.status = 503;
  }
}

// Vercel overwrites x-forwarded-for with the public client IP; x-vercel-forwarded-for is the
// same value but survives a proxy in front of Vercel. Fall back to the first XFF hop locally.
export function clientIp(req) {
  const raw = (
    req.headers.get('x-vercel-forwarded-for') ||
    req.headers.get('x-forwarded-for') ||
    ''
  ).split(',')[0].trim();
  return /^[0-9a-fA-F:.]{2,45}$/.test(raw) ? raw : 'local';
}

export async function ensureRateLimitIndexes() {
  const database = await db();
  const cache = globalThis._rateLimitIndexes || (globalThis._rateLimitIndexes = new Map());
  const key = database.databaseName + ':rate_limits-v1';
  if (!cache.has(key)) {
    const pending = database.collection(RATE_LIMIT_COLLECTION).createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'rate_limits_ttl_idx' },
    ).catch(e => { cache.delete(key); throw e; });
    cache.set(key, pending);
  }
  return cache.get(key);
}

export async function checkRateLimit(req, name, max, { windowMs = DEFAULT_WINDOW_MS, now = Date.now() } = {}) {
  const ip = clientIp(req);
  const bucket = Math.floor(now / windowMs);
  const expiresAt = new Date((bucket + 1) * windowMs);
  const key = `${name}:${ip}:${bucket}`;
  let doc;
  try {
    await ensureRateLimitIndexes();
    const collection = (await db()).collection(RATE_LIMIT_COLLECTION);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        doc = await collection.findOneAndUpdate(
          { _id: key },
          { $inc: { count: 1 }, $setOnInsert: { expiresAt, createdAt: new Date(now) } },
          { upsert: true, returnDocument: 'after' },
        );
        break;
      } catch (e) {
        // Concurrent first request for a new bucket can race on the upsert; retry the atomic increment.
        if (e && e.code === 11000 && attempt === 0) continue;
        throw e;
      }
    }
  } catch (e) {
    logError('rate_limit.storage', e);
    throw new RateLimitError();
  }
  const count = doc?.count ?? 1;
  if (count > max) {
    const retryAfter = Math.max(1, Math.ceil((expiresAt.getTime() - now) / 1000));
    return { allowed: false, retryAfter, count };
  }
  return { allowed: true, retryAfter: 0, count };
}
