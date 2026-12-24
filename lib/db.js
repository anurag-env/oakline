import { MongoClient } from 'mongodb';
import cfg from './config.js';
import { seed } from './content.js';
import { logError } from './log.js';
export const hasDb = () => Boolean(process.env.MONGODB_URI);
export async function db() {
  if (!hasDb()) throw new Error('MONGODB_URI is not set');
  if (!globalThis._mongo) {
    globalThis._mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }).connect()
      .catch(e => { globalThis._mongo = null; throw e; });
  }
  return (await globalThis._mongo).db(process.env.MONGODB_DB || cfg.id);
}
function present(doc, base) {
  // Stored docs may be partial or from an older version; fill safe defaults so reads never crash.
  return {
    settings: { ...base.settings, ...(doc.settings || {}) },
    items: Array.isArray(doc.items) ? doc.items : base.items,
    reviews: Array.isArray(doc.reviews) ? doc.reviews : [],
    images: doc.images && typeof doc.images === 'object' && !Array.isArray(doc.images) ? doc.images : {},
  };
}

async function loadContent() {
  const base = seed();
  if (!hasDb()) throw new Error('Database is not configured');
  const doc = await (await db()).collection('content').findOne({ _id: 'main' });
  return doc ? present(doc, base) : base;
}

// Admin and order pricing must fail closed: never substitute starter content when a read fails.
export async function getContentStrict() {
  return loadContent();
}

// Index creation is idempotent; cache the promise per database to avoid repeating it on every request.
export async function ensureOrderIndexes() {
  const database = await db();
  const cache = globalThis._orderIndexes || (globalThis._orderIndexes = new Map());
  const key = database.databaseName + ':orders-v2';
  if (!cache.has(key)) {
    const pending = database.collection('orders').createIndexes([
      { key: { at: -1 }, name: 'orders_at_idx' },
      { key: { status: 1, at: -1 }, name: 'orders_status_at_idx' },
      // Partial unique index: old orders without a key are excluded, new retries conflict on the key.
      { key: { idempotencyKey: 1 }, name: 'orders_idempotency_key_idx', unique: true,
        partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
    ]).catch(e => { cache.delete(key); throw e; });
    cache.set(key, pending);
  }
  return cache.get(key);
}

// The public site still opens with starter content if the database is not reachable.
export async function getContent() {
  if (!hasDb()) return seed();
  try {
    return await loadContent();
  } catch (e) { logError('content.public_read', e); return seed(); }
}
