import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';

// Tests must never touch the live database. Load local env, then force a test DB name.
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

const { seed } = await import('../lib/content.js');
const { createOrder, OrderError } = await import('../lib/orders.js');
const { getContentStrict } = await import('../lib/db.js');

let client, db;
before(async () => {
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  db = client.db(testDb);
});
beforeEach(async () => {
  await db.collection('orders').deleteMany({});
  await db.collection('content').deleteMany({});
});
after(async () => {
  if (db) {
    await db.collection('orders').deleteMany({});
    await db.collection('content').deleteMany({});
  }
  if (client) await client.close();
  if (globalThis._mongo) {
    try { await (await globalThis._mongo).close(); } catch {}
    globalThis._mongo = null;
  }
});

test('order prices and totals come from the stored catalogue, not the request', async () => {
  const content = seed();
  content.items[0].price = 5000;
  await db.collection('content').insertOne({ _id: 'main', ...content });

  const r = await createOrder({
    type: 'order',
    name: 'Test Buyer',
    phone: '+91 98765 43210',
    address: '1 Test Street',
    lines: [{ id: 'i1', qty: 2, price: 1 }],
    total: 2,
  });
  assert.equal(r.ok, true);

  const saved = await db.collection('orders').findOne({});
  assert.equal(saved.lines.length, 1);
  assert.equal(saved.lines[0].price, 5000);
  assert.equal(saved.lines[0].qty, 2);
  assert.equal(saved.total, 10000);
});

test('reachable database with no content document uses seed content for admin and orders', async () => {
  const strict = await getContentStrict();
  assert.equal(strict.items.length, seed().items.length);
  assert.equal(strict.items[0].id, 'i1');

  const r = await createOrder({
    type: 'order',
    name: 'Test Buyer',
    phone: '+91 98765 43210',
    address: '1 Test Street',
    lines: [{ id: 'i1', qty: 1 }],
  });
  assert.equal(r.ok, true);
  const saved = await db.collection('orders').findOne({});
  assert.equal(saved.lines[0].price, seed().items[0].price);
  assert.equal(saved.total, seed().items[0].price);
});

test('order fails closed when the database is not configured', async () => {
  const savedUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = '';
  try {
    await assert.rejects(
      createOrder({
        type: 'order',
        name: 'Test Buyer',
        phone: '+91 98765 43210',
        address: '1 Test Street',
        lines: [{ id: 'i1', qty: 1 }],
      }),
      e => e instanceof OrderError && e.status === 503,
    );
    assert.equal(await db.collection('orders').countDocuments(), 0);
  } finally {
    process.env.MONGODB_URI = savedUri;
  }
});

test('strict content read fails closed when the database is not configured', async () => {
  const savedUri = process.env.MONGODB_URI;
  process.env.MONGODB_URI = '';
  try {
    await assert.rejects(getContentStrict());
  } finally {
    process.env.MONGODB_URI = savedUri;
  }
});
