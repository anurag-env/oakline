import { NextResponse } from 'next/server';
import { isAdmin, limited } from '../../../lib/auth.js';
import { createOrder, OrderError, updateOrderStatus, listOrders } from '../../../lib/orders.js';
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
  try { return NextResponse.json({ orders: await listOrders() }); }
  catch (e) {
    if (e instanceof OrderError) return bad(e.message, e.status);
    console.error('Order list failed:', e.message);
    return bad('Could not load orders right now.', 503);
  }
}
export async function PATCH(req) {
  if (!await isAdmin()) return bad('Please log in', 401);
  let b;
  try { b = await readJsonBody(req, 4096); }
  catch (e) { return bad(e.message, e.status || 400); }
  try { return NextResponse.json(await updateOrderStatus(b)); }
  catch (e) {
    if (e instanceof OrderError) return bad(e.message, e.status);
    console.error('Order update failed:', e.message);
    return bad('We could not update this order right now.', 503);
  }
}
