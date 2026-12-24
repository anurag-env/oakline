import { NextResponse } from 'next/server';
import { isAdmin } from '../../../lib/auth.js';
import { createOrder, OrderError, updateOrderStatus, listOrders } from '../../../lib/orders.js';
import { readJsonBody, HttpError } from '../../../lib/http.js';
import { checkRateLimit } from '../../../lib/rate-limit.js';
import { logError } from '../../../lib/log.js';
export const dynamic = 'force-dynamic';
const bad = (error, status, headers) => NextResponse.json({ error }, { status, headers });
export async function POST(req) {
  let limit;
  try { limit = await checkRateLimit(req, 'order', 20); }
  catch (e) { logError('orders.rate_limit', e); return bad('Service temporarily unavailable. Please try again.', 503); }
  if (!limit.allowed) return bad('Too many requests. Try again later.', 429, { 'Retry-After': String(limit.retryAfter) });
  let b;
  try { b = await readJsonBody(req); }
  catch (e) {
    if (e instanceof HttpError) return bad(e.message, e.status);
    logError('orders.body', e);
    return bad('Something went wrong. Please try again.', 500);
  }
  if (b.website) return NextResponse.json({ ok:true }); // spam trap
  try {
    return NextResponse.json(await createOrder(b));
  } catch (e) {
    if (e instanceof OrderError || e instanceof HttpError) return bad(e.message, e.status);
    logError('orders.create', e);
    return bad('Something went wrong. Please try again.', 500);
  }
}
export async function GET() {
  if (!await isAdmin()) return bad('Please log in', 401);
  try { return NextResponse.json({ orders: await listOrders() }); }
  catch (e) {
    if (e instanceof OrderError) return bad(e.message, e.status);
    logError('orders.list', e);
    return bad('Something went wrong. Please try again.', 500);
  }
}
export async function PATCH(req) {
  if (!await isAdmin()) return bad('Please log in', 401);
  let b;
  try { b = await readJsonBody(req, 4096); }
  catch (e) {
    if (e instanceof HttpError) return bad(e.message, e.status);
    logError('orders.update_body', e);
    return bad('Something went wrong. Please try again.', 500);
  }
  try { return NextResponse.json(await updateOrderStatus(b)); }
  catch (e) {
    if (e instanceof OrderError) return bad(e.message, e.status);
    logError('orders.update', e);
    return bad('Something went wrong. Please try again.', 500);
  }
}
