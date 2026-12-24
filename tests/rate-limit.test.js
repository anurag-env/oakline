import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
}
loadEnv(path.resolve('.env.local'));
const liveDb = process.env.MONGODB_DB || 'oakline';
const testDb = process.env.TEST_MONGODB_DB || `${liveDb}_test`;
if (!/test/i.test(testDb) || testDb === liveDb) {
  throw new Error(`Refusing to run tests against non-test database "${testDb}"`);
}
const uri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;
if (!uri) throw new Error('Set MONGODB_URI or TEST_MONGODB_URI to run tests');
process.env.MONGODB_URI = uri;
process.env.MONGODB_DB = testDb;

const {
  checkRateLimit, clientIp, ensureRateLimitIndexes, RateLimitError,
  RATE_LIMIT_COLLECTION, DEFAULT_WINDOW_MS,
} = await import('../lib/rate-limit.js');

let client, db;
before(async () => {
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  db = client.db(testDb);
});
beforeEach(async () => {
  await db.collection(RATE_LIMIT_COLLECTION).deleteMany({});
});
after(async () => {
  if (db) await db.collection(RATE_LIMIT_COLLECTION).deleteMany({});
  if (client) await client.close();
  if (globalThis._mongo) {
    try { await (await globalThis._mongo).close(); } catch {}
    globalThis._mongo = null;
  }
});

const req = (headers = {}) => new Request('http://localhost/api/test', { method: 'POST', headers });

test('clientIp prefers x-vercel-forwarded-for, falls back to first x-forwarded-for hop, and sanitizes', () => {
  assert.equal(clientIp(req({ 'x-vercel-forwarded-for': '203.0.113.9', 'x-forwarded-for': '198.51.100.1, 10.0.0.1' })), '203.0.113.9');
  assert.equal(clientIp(req({ 'x-forwarded-for': '198.51.100.2, 10.0.0.1' })), '198.51.100.2');
  assert.equal(clientIp(req({ 'x-forwarded-for': '2001:db8::1' })), '2001:db8::1');
  assert.equal(clientIp(req({ 'x-vercel-forwarded-for': 'not an ip<script>' })), 'local');
  assert.equal(clientIp(req()), 'local');
});

test('rate limit collection has a TTL index on expiresAt', async () => {
  await ensureRateLimitIndexes();
  const indexes = await db.collection(RATE_LIMIT_COLLECTION).indexes();
  const ttl = indexes.find(i => i.name === 'rate_limits_ttl_idx');
  assert.ok(ttl, 'TTL index missing');
  assert.deepEqual(ttl.key, { expiresAt: 1 });
  assert.equal(ttl.expireAfterSeconds, 0);
});

test('increments atomically per key and blocks after max with Retry-After', async () => {
  const now = 1_700_000_000_000;
  const r = req({ 'x-vercel-forwarded-for': '203.0.113.10' });
  const a = await checkRateLimit(r, 'orders', 2, { now });
  const b = await checkRateLimit(r, 'orders', 2, { now });
  const c = await checkRateLimit(r, 'orders', 2, { now });
  assert.equal(a.allowed, true);
  assert.equal(b.allowed, true);
  assert.equal(c.allowed, false);
  assert.ok(c.retryAfter > 0 && c.retryAfter <= DEFAULT_WINDOW_MS / 1000);

  const doc = await db.collection(RATE_LIMIT_COLLECTION).findOne({});
  assert.equal(doc.count, 3);
  assert.ok(doc.expiresAt instanceof Date && doc.expiresAt.getTime() > now);

  // Separate IP, limiter name and window buckets do not consume each other.
  assert.equal((await checkRateLimit(req({ 'x-vercel-forwarded-for': '203.0.113.11' }), 'orders', 2, { now })).allowed, true);
  assert.equal((await checkRateLimit(r, 'login', 2, { now })).allowed, true);
  assert.equal((await checkRateLimit(r, 'orders', 2, { now: now + DEFAULT_WINDOW_MS })).allowed, true);
});

test('parallel requests increment atomically and only max are allowed', async () => {
  const now = 1_700_000_100_000;
  const r = req({ 'x-vercel-forwarded-for': '203.0.113.20' });
  const results = await Promise.all(Array.from({ length: 20 }, () => checkRateLimit(r, 'upload', 5, { now })));
  assert.equal(results.filter(x => x.allowed).length, 5);
  const doc = await db.collection(RATE_LIMIT_COLLECTION).findOne({});
  assert.equal(doc.count, 20);
});

test('limiter database failure fails closed with 503 RateLimitError', async () => {
  const savedUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = '';
  try {
    await assert.rejects(
      checkRateLimit(req({ 'x-forwarded-for': '203.0.113.30' }), 'orders', 20),
      e => e instanceof RateLimitError && e.status === 503,
    );
  } finally {
    process.env.MONGODB_URI = savedUri;
  }
});
