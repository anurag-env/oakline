import { NextResponse } from 'next/server';
import { checkPassword, configured, makeToken } from '../../../lib/auth.js';
import { checkRateLimit } from '../../../lib/rate-limit.js';
import { readJsonBody, HttpError } from '../../../lib/http.js';
import { logError } from '../../../lib/log.js';
const error = (message, status, headers) => NextResponse.json({ error: message }, { status, headers });
export async function POST(req) {
  if (!configured()) return error('Set ADMIN_PASSWORD (8+ characters) and SESSION_SECRET (16+ characters) on the server.', 503);
  let limit;
  try { limit = await checkRateLimit(req, 'login', 10); }
  catch (e) { logError('login.rate_limit', e); return error('Service temporarily unavailable. Please try again.', 503); }
  if (!limit.allowed) return error('Too many tries. Wait 10 minutes.', 429, { 'Retry-After': String(limit.retryAfter) });
  let body;
  try { body = await readJsonBody(req, 4096); }
  catch (e) {
    if (e instanceof HttpError) return error(e.message, e.status);
    logError('login.body', e);
    return error('Something went wrong. Please try again.', 500);
  }
  if (!checkPassword(body.password)) return error('Wrong password', 401);
  try {
    const res = NextResponse.json({ ok:true });
    res.cookies.set('admin', makeToken(), { httpOnly:true, sameSite:'strict', secure:process.env.NODE_ENV==='production', path:'/', maxAge:43200 });
    return res;
  } catch (e) {
    logError('login.session', e);
    return error('Something went wrong. Please try again.', 500);
  }
}
export async function DELETE() { const res = NextResponse.json({ ok:true }); res.cookies.delete('admin'); return res; }
