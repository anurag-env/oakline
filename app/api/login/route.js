import { NextResponse } from 'next/server';
import { checkPassword, configured, makeToken, limited } from '../../../lib/auth.js';
export async function POST(req) {
  if (!configured()) return NextResponse.json({ error:'Set ADMIN_PASSWORD (8+ characters) and SESSION_SECRET (16+ characters) on the server.' }, { status:503 });
  if (limited(req, 'login', 10)) return NextResponse.json({ error:'Too many tries. Wait 10 minutes.' }, { status:429 });
  const { password } = await req.json().catch(() => ({}));
  if (!checkPassword(password)) return NextResponse.json({ error:'Wrong password' }, { status:401 });
  const res = NextResponse.json({ ok:true });
  res.cookies.set('admin', makeToken(), { httpOnly:true, sameSite:'strict', secure:process.env.NODE_ENV==='production', path:'/', maxAge:43200 });
  return res;
}
export async function DELETE() { const res = NextResponse.json({ ok:true }); res.cookies.delete('admin'); return res; }
