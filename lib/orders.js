import { db, getContentStrict } from './db.js';

const str = (v, n) => String(v ?? '').trim().slice(0, n);

export class OrderError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export async function createOrder(b) {
  const o = { type:b.type==='order'?'order':'enquiry', name:str(b.name,80), phone:str(b.phone,20), email:str(b.email,120),
    address:str(b.address,400), date:str(b.date,40), message:str(b.message,1000), status:'new', at:new Date() };
  if (!o.name || !/^[+\d][\d\s-]{6,}$/.test(o.phone)) throw new OrderError('Enter your name and a valid phone number');
  if (o.type === 'order') {
    let items;
    try {
      // Prices come from the stored catalogue, never from the browser. Fail closed if it cannot be read.
      ({ items } = await getContentStrict());
    } catch (e) {
      console.error('Catalogue read failed:', e.message);
      throw new OrderError('We could not confirm prices right now. Please call us.', 503);
    }
    o.lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 50).flatMap(l => {
      const it = Array.isArray(items) ? items.find(x => x && x.id === l?.id) : null;
      const price = Number(it?.price);
      if (!it || !Number.isFinite(price) || price < 0) return [];
      const qty = Math.min(99, Math.max(0, Math.floor(Number(l.qty) || 0)));
      return qty ? [{ id:it.id, name:it.name, price, qty }] : [];
    });
    if (!o.lines.length || !o.address) throw new OrderError('Add at least one product and a delivery address');
    o.total = o.lines.reduce((s, l) => s + l.price*l.qty, 0);
  }
  try {
    const r = await (await db()).collection('orders').insertOne(o);
    if (!r.acknowledged) throw new Error('Write was not acknowledged');
  } catch (e) {
    console.error('Order save failed:', e.message);
    throw new OrderError('We could not save this right now. Please call us.', 503);
  }
  return { ok: true };
}
