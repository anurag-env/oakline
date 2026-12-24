import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { isAdmin, limited } from '../../../lib/auth.js';
import { db, getContent } from '../../../lib/db.js';
export const dynamic = 'force-dynamic';
const str = (v, n) => String(v ?? '').trim().slice(0, n);
const bad = (error, status=400) => NextResponse.json({ error }, { status });
export async function POST(req) {
  if (limited(req, 'order', 20)) return bad('Too many requests. Try again later.', 429);
  const b = await req.json().catch(() => ({}));
  if (b.website) return NextResponse.json({ ok:true }); // spam trap
  const o = { type:b.type==='order'?'order':'enquiry', name:str(b.name,80), phone:str(b.phone,20), email:str(b.email,120),
    address:str(b.address,400), date:str(b.date,40), message:str(b.message,1000), status:'new', at:new Date() };
  if (!o.name || !/^[+\d][\d\s-]{6,}$/.test(o.phone)) return bad('Enter your name and a valid phone number');
  if (o.type === 'order') {
    const { items } = await getContent(); // prices come from the server, never from the browser
    o.lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 50).flatMap(l => {
      const it = items.find(x => x.id === l.id), qty = Math.min(99, Math.max(0, Math.floor(Number(l.qty) || 0)));
      return it && qty ? [{ id:it.id, name:it.name, price:it.price, qty }] : [];
    });
    if (!o.lines.length || !o.address) return bad('Add at least one product and a delivery address');
    o.total = o.lines.reduce((s, l) => s + l.price*l.qty, 0);
  }
  try { await (await db()).collection('orders').insertOne(o); }
  catch (e) { console.error(e.message); return bad('We could not save this right now. Please call us.', 503); }
  return NextResponse.json({ ok:true });
}
export async function GET() {
  if (!await isAdmin()) return bad('Please log in', 401);
  try { return NextResponse.json({ orders: await (await db()).collection('orders').find().sort({ at:-1 }).limit(300).toArray() }); }
  catch (e) { return bad(e.message, 500); }
}
export async function PATCH(req) {
  if (!await isAdmin()) return bad('Please log in', 401);
  const { id, status } = await req.json().catch(() => ({}));
  if (!/^[a-f0-9]{24}$/.test(id) || !['new','confirmed','done','cancelled'].includes(status)) return bad('Invalid');
  try { await (await db()).collection('orders').updateOne({ _id:new ObjectId(id) }, { $set:{ status } }); }
  catch (e) { return bad(e.message, 500); }
  return NextResponse.json({ ok:true });
}
