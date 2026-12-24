import crypto from 'node:crypto';
import { ObjectId } from 'mongodb';
import { db, getContentStrict, ensureOrderIndexes } from './db.js';
import { logError } from './log.js';

export class OrderError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const SINGLE_CTRL = /[\u0000-\u001f\u007f]/;
const MULTI_CTRL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const NAME_RE = /^[\p{L}][\p{L} ]*$/u;
const EMAIL_RE =
  /^[A-Za-z0-9]+(?:[._%+-][A-Za-z0-9]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;
// Forms send "+<country code> <10-digit local number>".
const PHONE_RE = /^\+[1-9]\d{0,2} \d{10}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_LINES = 50;
const MAX_QTY = 99;
const KEY_RE = /^[A-Za-z0-9_-]{16,64}$/;

function text(value, label, max, { required = false, multiline = false } = {}) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw new OrderError(`Enter a valid ${label}.`);
  const v = value.trim();
  if (required && !v) throw new OrderError(`Enter your ${label}.`);
  if (v.length > max) throw new OrderError(`${label[0].toUpperCase() + label.slice(1)} is too long (maximum ${max} characters).`);
  if ((multiline ? MULTI_CTRL : SINGLE_CTRL).test(v)) throw new OrderError(`Enter a valid ${label}.`);
  return v;
}

function validDate(v) {
  if (!v) return true;
  if (!DATE_RE.test(v)) return false;
  const [y, m, d] = v.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function normaliseLines(raw) {
  if (!Array.isArray(raw) || raw.length === 0) throw new OrderError('Add at least one product to your order.');
  if (raw.length > MAX_LINES) throw new OrderError(`Too many items in one order (maximum ${MAX_LINES}).`);
  const merged = new Map();
  for (const l of raw) {
    if (!l || typeof l !== 'object' || Array.isArray(l)) throw new OrderError('Invalid item in your order.');
    if (typeof l.id !== 'string' || !l.id.trim() || l.id.trim().length > 40) throw new OrderError('Invalid item in your order.');
    if (typeof l.qty !== 'number' || !Number.isInteger(l.qty) || l.qty < 1) {
      throw new OrderError('Each item needs a whole quantity of at least 1.');
    }
    const id = l.id.trim();
    const qty = Math.min(MAX_QTY, l.qty);
    merged.set(id, Math.min(MAX_QTY, (merged.get(id) || 0) + qty));
  }
  return merged;
}

const publicOrder = doc => ({
  id: String(doc._id),
  type: doc.type,
  status: doc.status,
  total: doc.total ?? 0,
  lines: Array.isArray(doc.lines) ? doc.lines : [],
  at: doc.at,
});

export async function createOrder(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new OrderError('Invalid request body.');
  if (b.type !== 'order' && b.type !== 'enquiry') throw new OrderError('Invalid request type.');
  if (typeof b.idempotencyKey !== 'string' || !KEY_RE.test(b.idempotencyKey)) {
    throw new OrderError('Invalid order key. Please refresh the page and try again.');
  }
  const idempotencyKey = b.idempotencyKey;

  const name = text(b.name, 'name', 80, { required: true });
  if (!NAME_RE.test(name)) {
    throw new OrderError('Enter your name using letters and spaces only (no numbers or symbols).');
  }
  const phone = text(b.phone, 'phone number', 20, { required: true });
  if (!PHONE_RE.test(phone)) {
    throw new OrderError('Enter a valid phone number with a country code and a 10-digit number.');
  }
  const email = text(b.email, 'email address', 120);
  if (email && !EMAIL_RE.test(email)) throw new OrderError('Enter a valid email address, or leave it blank.');
  const date = text(b.date, 'date', 40);
  if (!validDate(date)) throw new OrderError('Enter a valid date (YYYY-MM-DD).');
  const message = text(b.message, 'message', 1000, { multiline: true });
  const o = { type: b.type, name, phone, email, address: '', date, message, status: 'new', at: new Date() };

  if (o.type === 'order') {
    o.address = text(b.address, 'delivery address', 400, { required: true, multiline: true });
    const requested = normaliseLines(b.lines);
    let items;
    try {
      // Prices come from the stored catalogue, never from the browser. Fail closed if it cannot be read.
      ({ items } = await getContentStrict());
    } catch (e) {
      logError('orders.catalogue_read', e);
      throw new OrderError('We could not confirm prices right now. Please call us.', 503);
    }
    const catalogue = new Map((Array.isArray(items) ? items : []).map(it => [it?.id, it]));
    o.lines = [...requested.entries()].map(([id, qty]) => {
      const it = catalogue.get(id);
      if (!it) throw new OrderError('One of the items in your order is no longer available. Please refresh your cart.');
      const price = Number(it.price);
      if (!Number.isFinite(price) || price < 0) {
        logError('orders.catalogue_price', new Error('Invalid catalogue price for item ' + id));
        throw new OrderError('We could not confirm prices right now. Please call us.', 503);
      }
      return { id: it.id, name: it.name, price, qty };
    });
    o.total = o.lines.reduce((s, l) => s + l.price * l.qty, 0);
  } else {
    o.address = text(b.address, 'address', 400, { multiline: true });
  }

  // Fingerprint the normalized request (not server prices) so retries must match the original data.
  const hashLines = (o.lines || []).map(l => [l.id, l.qty]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  o.idempotencyKey = idempotencyKey;
  o.requestHash = crypto.createHash('sha256').update(JSON.stringify({
    type: o.type, name: o.name, phone: o.phone, email: o.email, address: o.address,
    date: o.date, message: o.message, lines: hashLines,
  })).digest('hex');

  let collection;
  try {
    await ensureOrderIndexes();
    collection = (await db()).collection('orders');
  } catch (e) {
    logError('orders.storage_setup', e);
    throw new OrderError('We could not save this right now. Please call us.', 503);
  }
  try {
    const r = await collection.insertOne(o);
    if (!r.acknowledged || !r.insertedId) throw new Error('Insert was not acknowledged');
    return { ok: true, order: publicOrder({ ...o, _id: r.insertedId }) };
  } catch (e) {
    // Let the unique index arbitrate concurrent retries; never check-then-insert.
    if (e && e.code === 11000) {
      let existing;
      try { existing = await collection.findOne({ idempotencyKey }); }
      catch (err) {
        logError('orders.idempotency_lookup', err);
        throw new OrderError('We could not save this right now. Please call us.', 503);
      }
      if (existing) {
        if (existing.requestHash === o.requestHash) return { ok: true, order: publicOrder(existing) };
        throw new OrderError('This order key was already used with different details. Please start a new order.', 409);
      }
    }
    logError('orders.save', e);
    throw new OrderError('We could not save this right now. Please call us.', 503);
  }
}

export const ORDER_STATUSES = ['new', 'confirmed', 'done', 'cancelled'];

export async function updateOrderStatus({ id, status } = {}) {
  if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id)) throw new OrderError('Invalid order id.', 400);
  if (!ORDER_STATUSES.includes(status)) throw new OrderError('Invalid order status.', 400);
  let r;
  try {
    r = await (await db()).collection('orders').updateOne({ _id: new ObjectId(id) }, { $set: { status } });
  } catch (e) {
    logError('orders.update', e);
    throw new OrderError('We could not update this order right now.', 503);
  }
  if (!r.acknowledged) {
    logError('orders.update_unacknowledged', new Error('Write was not acknowledged'));
    throw new OrderError('We could not update this order right now.', 503);
  }
  if (r.matchedCount === 0) throw new OrderError('Order not found.', 404);
  return { ok: true };
}

export async function listOrders(limit = 300) {
  try {
    await ensureOrderIndexes();
    return await (await db()).collection('orders').find().sort({ at: -1 }).limit(limit).toArray();
  } catch (e) {
    logError('orders.list', e);
    throw new OrderError('Could not load orders right now.', 503);
  }
}
