import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';
import { randomUUID } from 'node:crypto';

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
const { createOrder, OrderError, updateOrderStatus, listOrders } = await import('../lib/orders.js');
const { getContentStrict, ensureOrderIndexes } = await import('../lib/db.js');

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
    phone: '+91 9876543210',
    address: '1 Test Street',
    lines: [{ id: 'i1', qty: 2, price: 1 }],
    total: 2,
    idempotencyKey: randomUUID(),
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
    phone: '+91 9876543210',
    address: '1 Test Street',
    lines: [{ id: 'i1', qty: 1 }],
    idempotencyKey: randomUUID(),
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
        phone: '+91 9876543210',
        address: '1 Test Street',
        lines: [{ id: 'i1', qty: 1 }],
        idempotencyKey: randomUUID(),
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

async function insertSeedContent() {
  await db.collection('content').insertOne({ _id: 'main', ...seed() });
}

const validOrder = () => ({
  type: 'order',
  name: 'Test Buyer',
  phone: '+91 9876543210',
  address: '1 Test Street',
  lines: [{ id: 'i1', qty: 1 }],
  idempotencyKey: randomUUID(),
});

test('duplicate item IDs are merged and quantities capped at 99', async () => {
  await insertSeedContent();
  const r = await createOrder({
    ...validOrder(),
    lines: [{ id: 'i1', qty: 60 }, { id: 'i1', qty: 60 }, { id: 'i2', qty: 150 }],
  });
  assert.equal(r.ok, true);
  const saved = await db.collection('orders').findOne({});
  assert.equal(saved.lines.length, 2);
  assert.deepEqual(saved.lines.map(l => [l.id, l.qty]), [['i1', 99], ['i2', 99]]);
  assert.equal(saved.total, 99 * seed().items[0].price + 99 * seed().items[1].price);
});

test('rejects invalid order fields with 400', async () => {
  await insertSeedContent();
  const cases = [
    [{ name: '' }, 'name'],
    [{ name: 'a'.repeat(81) }, 'too long'],
    [{ name: 'Test Buyer 123' }, 'letters'],
    [{ name: 'Test@Buyer' }, 'letters'],
    [{ phone: '12345' }, 'phone'],
    [{ phone: 'abcdefghij' }, 'phone'],
    [{ phone: '+91 12345678901' }, 'phone'],
    [{ phone: '9876543210' }, 'phone'],
    [{ email: 'not-an-email' }, 'email'],
    [{ address: '' }, 'address'],
    [{ date: '2026-02-30' }, 'date'],
    [{ date: 'tomorrow' }, 'date'],
    [{ message: 'x'.repeat(1001) }, 'message'],
    [{ type: 'admin' }, 'type'],
  ];
  for (const [override, phrase] of cases) {
    await assert.rejects(
      createOrder({ ...validOrder(), ...override }),
      e => e instanceof OrderError && e.status === 400 && e.message.toLowerCase().includes(phrase),
      JSON.stringify(override),
    );
  }
});

test('rejects invalid lines with 400 instead of silently dropping them', async () => {
  await insertSeedContent();
  const cases = [
    [{ lines: undefined }, 'at least one'],
    [{ lines: [] }, 'at least one'],
    [{ lines: 'i1' }, 'at least one'],
    [{ lines: [{ id: 'missing', qty: 1 }] }, 'no longer available'],
    [{ lines: [{ id: '', qty: 1 }] }, 'invalid item'],
    [{ lines: [{ id: 123, qty: 1 }] }, 'invalid item'],
    [{ lines: [{ id: 'i1', qty: 0 }] }, 'quantity'],
    [{ lines: [{ id: 'i1', qty: -1 }] }, 'quantity'],
    [{ lines: [{ id: 'i1', qty: 1.5 }] }, 'quantity'],
    [{ lines: [{ id: 'i1', qty: '2' }] }, 'quantity'],
    [{ lines: Array.from({ length: 51 }, () => ({ id: 'i1', qty: 1 })) }, 'too many'],
  ];
  for (const [override, phrase] of cases) {
    await assert.rejects(
      createOrder({ ...validOrder(), ...override }),
      e => e instanceof OrderError && e.status === 400 && e.message.toLowerCase().includes(phrase),
      JSON.stringify(override),
    );
  }
  assert.equal(await db.collection('orders').countDocuments(), 0);
});

test('valid enquiry is stored without lines or address requirement', async () => {
  const r = await createOrder({
    type: 'enquiry',
    name: 'Test Enquirer',
    phone: '+91 9876543210',
    email: 'test@example.com',
    date: '2026-12-31',
    message: 'Do you deliver on weekends?',
    idempotencyKey: randomUUID(),
  });
  assert.equal(r.ok, true);
  const saved = await db.collection('orders').findOne({});
  assert.equal(saved.type, 'enquiry');
  assert.equal(saved.name, 'Test Enquirer');
  assert.equal(saved.email, 'test@example.com');
  assert.equal(saved.date, '2026-12-31');
  assert.equal(saved.lines, undefined);
});

test('enquiry rejects invalid date and email', async () => {
  const base = { type: 'enquiry', name: 'Test Enquirer', phone: '+91 9876543210', idempotencyKey: randomUUID() };
  await assert.rejects(createOrder({ ...base, date: '31-12-2026' }), e => e instanceof OrderError && e.status === 400);
  await assert.rejects(createOrder({ ...base, email: 'bad@' }), e => e instanceof OrderError && e.status === 400);
});


test('order listing indexes are created idempotently', async () => {
  await insertSeedContent();
  await createOrder(validOrder());
  await ensureOrderIndexes();
  const first = await db.collection('orders').indexes();
  const byName = Object.fromEntries(first.map(i => [i.name, i]));
  assert.deepEqual(byName.orders_at_idx.key, { at: -1 });
  assert.deepEqual(byName.orders_status_at_idx.key, { status: 1, at: -1 });
  assert.deepEqual(byName.orders_idempotency_key_idx.key, { idempotencyKey: 1 });
  assert.equal(byName.orders_idempotency_key_idx.unique, true);
  assert.deepEqual(byName.orders_idempotency_key_idx.partialFilterExpression, { idempotencyKey: { $type: 'string' } });
  await ensureOrderIndexes();
  const second = await db.collection('orders').indexes();
  assert.equal(second.length, first.length);
});

test('updateOrderStatus validates id and status, returns 404 when missing, and updates existing', async () => {
  await insertSeedContent();
  await createOrder(validOrder());
  const saved = await db.collection('orders').findOne({});

  for (const badId of ['', 'abc', 'g'.repeat(24), 'a'.repeat(23), 'a'.repeat(25), null, 123]) {
    await assert.rejects(updateOrderStatus({ id: badId, status: 'done' }),
      e => e instanceof OrderError && e.status === 400 && e.message.toLowerCase().includes('id'));
  }
  for (const badStatus of ['', 'pending', 'shipped', null, 1]) {
    await assert.rejects(updateOrderStatus({ id: String(saved._id), status: badStatus }),
      e => e instanceof OrderError && e.status === 400 && e.message.toLowerCase().includes('status'));
  }
  await assert.rejects(updateOrderStatus({ id: '0123456789abcdef01234567', status: 'done' }),
    e => e instanceof OrderError && e.status === 404);

  const r = await updateOrderStatus({ id: String(saved._id), status: 'confirmed' });
  assert.deepEqual(r, { ok: true });
  const updated = await db.collection('orders').findOne({ _id: saved._id });
  assert.equal(updated.status, 'confirmed');

  const same = await updateOrderStatus({ id: String(saved._id), status: 'confirmed' });
  assert.deepEqual(same, { ok: true });
});

test('listOrders returns stored orders newest first', async () => {
  await insertSeedContent();
  await createOrder(validOrder());
  await db.collection('orders').insertOne({ type: 'enquiry', name: 'Old', phone: '+91 9876543210', status: 'new', at: new Date(Date.now() - 60000) });
  const orders = await listOrders();
  assert.equal(orders.length, 2);
  assert.equal(orders[0].name, 'Test Buyer');
  assert.equal(orders[1].name, 'Old');
});


test('rejects missing or invalid idempotency keys with 400', async () => {
  await insertSeedContent();
  const cases = [undefined, '', 'short', 'has spaces!!!!!!!!', 'a'.repeat(65), 123];
  for (const key of cases) {
    await assert.rejects(
      createOrder({ ...validOrder(), idempotencyKey: key }),
      e => e instanceof OrderError && e.status === 400 && e.message.toLowerCase().includes('key'),
      String(key),
    );
  }
  assert.equal(await db.collection('orders').countDocuments(), 0);
});

test('retrying the same idempotency key returns the original order without duplicates', async () => {
  await insertSeedContent();
  const payload = { ...validOrder(), idempotencyKey: randomUUID() };
  const first = await createOrder(payload);
  assert.equal(first.ok, true);
  assert.ok(first.order.id);

  // Catalogue price changing must not alter the idempotent retry result.
  await db.collection('content').updateOne({ _id: 'main' }, { $set: { 'items.0.price': 9999 } });
  const second = await createOrder(payload);
  assert.equal(second.ok, true);
  assert.equal(second.order.id, first.order.id);
  assert.equal(second.order.total, first.order.total);
  assert.equal(await db.collection('orders').countDocuments(), 1);
});

test('same idempotency key with different details returns 409', async () => {
  await insertSeedContent();
  const payload = { ...validOrder(), idempotencyKey: randomUUID() };
  await createOrder(payload);
  await assert.rejects(createOrder({ ...payload, name: 'Other Person' }),
    e => e instanceof OrderError && e.status === 409);
  await assert.rejects(createOrder({ ...payload, lines: [{ id: 'i1', qty: 2 }] }),
    e => e instanceof OrderError && e.status === 409);
  assert.equal(await db.collection('orders').countDocuments(), 1);
  assert.equal((await db.collection('orders').findOne({})).name, 'Test Buyer');
});

test('parallel requests with the same key both succeed and store one order', async () => {
  await insertSeedContent();
  const payload = { ...validOrder(), idempotencyKey: randomUUID() };
  const [a, b] = await Promise.all([createOrder(payload), createOrder(payload)]);
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  assert.equal(a.order.id, b.order.id);
  assert.equal(await db.collection('orders').countDocuments(), 1);
});

test('old orders without an idempotency key remain valid with the partial unique index', async () => {
  await insertSeedContent();
  await ensureOrderIndexes();
  await db.collection('orders').insertOne({ type: 'order', name: 'Old 1', phone: '+91 9876543210', status: 'new', at: new Date() });
  await db.collection('orders').insertOne({ type: 'order', name: 'Old 2', phone: '+91 9876543210', status: 'new', at: new Date() });
  await createOrder(validOrder());
  assert.equal(await db.collection('orders').countDocuments(), 3);
});
