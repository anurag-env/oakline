import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { isAdmin, limited } from '../../../lib/auth.js';
import { db } from '../../../lib/db.js';
import { createOrder, OrderError } from '../../../lib/orders.js';
import { readJsonBody, HttpError } from '../../../lib/http.js';
export const dynamic = 'force-dynamic';
const bad = (error, status=400) => NextResponse.json({ error }, { status });
export async function POST(req) {
  if (limited(req, 'order', 20)) return bad('Too many requests. Try again later.', 429);
  let b;
  try { b = await readJsonBody(req); }
  catch (e) { return bad(e.message, e.status || 400); }
  if (b.website) return NextResponse.json({ ok:true }); // spam trap
  try {
    return NextResponse.json(await createOrder(b));
  } catch (e) {
    if (e instanceof OrderError || e instanceof HttpError) return bad(e.message, e.status);
    console.error('Order request failed:', e.message);
    return bad('We could not save this right now. Please call us.', 503);
  }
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
