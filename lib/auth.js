import crypto from 'node:crypto';
import { cookies } from 'next/headers';
const secret = () => process.env.SESSION_SECRET || '';
const sign = v => crypto.createHmac('sha256', secret()).update(v).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
export const configured = () => secret().length >= 16 && (process.env.ADMIN_PASSWORD || '').length >= 8;
export const checkPassword = p => configured() && same(sign(String(p)), sign(process.env.ADMIN_PASSWORD));
export const makeToken = () => { const exp = String(Date.now() + 1000*60*60*12); return exp + '.' + sign(exp); };
export async function isAdmin() {
  if (!configured()) return false;
  const [exp, mac] = ((await cookies()).get('admin')?.value || '').split('.');
  return Boolean(mac) && same(mac, sign(exp)) && Number(exp) > Date.now();
}
const hits = new Map();
export function limited(req, name, max) {
  const key = name + (req.headers.get('x-forwarded-for') || 'local').split(',')[0];
  const now = Date.now(), list = (hits.get(key) || []).filter(t => now - t < 600000);
  list.push(now); hits.set(key, list);
  return list.length > max;
}
