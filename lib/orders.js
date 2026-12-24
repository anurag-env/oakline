import { ObjectId } from 'mongodb';
import { db, getContentStrict, ensureOrderIndexes } from './db.js';

export class OrderError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const SINGLE_CTRL = /[\u0000-\u001f\u007f]/;
const MULTI_CTRL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?\d[\d\s-]{6,19}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_LINES = 50;
const MAX_QTY = 99;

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

export async function createOrder(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new OrderError('Invalid request body.');
  if (b.type !== 'order' && b.type !== 'enquiry') throw new OrderError('Invalid request type.');

  const name = text(b.name, 'name', 80, { required: true });
  const phone = text(b.phone, 'phone number', 20, { required: true });
  if (!PHONE_RE.test(phone) || (phone.match(/\d/g) || []).length < 7 || (phone.match(/\d/g) || []).length > 15) {
    throw new OrderError('Enter a valid phone number (7 to 15 digits, spaces, + or - allowed).');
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
      console.error('Catalogue read failed:', e.message);
      throw new OrderError('We could not confirm prices right now. Please call us.', 503);
    }
    const catalogue = new Map((Array.isArray(items) ? items : []).map(it => [it?.id, it]));
    o.lines = [...requested.entries()].map(([id, qty]) => {
      const it = catalogue.get(id);
      if (!it) throw new OrderError('One of the items in your order is no longer available. Please refresh your cart.');
      const price = Number(it.price);
      if (!Number.isFinite(price) || price < 0) {
        console.error('Invalid catalogue price for item:', id);
        throw new OrderError('We could not confirm prices right now. Please call us.', 503);
      }
      return { id: it.id, name: it.name, price, qty };
    });
    o.total = o.lines.reduce((s, l) => s + l.price * l.qty, 0);
  } else {
    o.address = text(b.address, 'address', 400, { multiline: true });
  }

  try {
    await ensureOrderIndexes();
    const r = await (await db()).collection('orders').insertOne(o);
    if (!r.acknowledged || !r.insertedId) throw new Error('Insert was not acknowledged');
  } catch (e) {
    console.error('Order save failed:', e.message);
    throw new OrderError('We could not save this right now. Please call us.', 503);
  }
  return { ok: true };
}

export const ORDER_STATUSES = ['new', 'confirmed', 'done', 'cancelled'];

export async function updateOrderStatus({ id, status } = {}) {
  if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id)) throw new OrderError('Invalid order id.', 400);
  if (!ORDER_STATUSES.includes(status)) throw new OrderError('Invalid order status.', 400);
  let r;
  try {
    r = await (await db()).collection('orders').updateOne({ _id: new ObjectId(id) }, { $set: { status } });
  } catch (e) {
    console.error('Order update failed:', e.message);
    throw new OrderError('We could not update this order right now.', 503);
  }
  if (!r.acknowledged) {
    console.error('Order update failed: write was not acknowledged');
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
    console.error('Order list failed:', e.message);
    throw new OrderError('Could not load orders right now.', 503);
  }
}
