import crypto from 'node:crypto';
import { cookies } from 'next/headers';
const secret = () => process.env.SESSION_SECRET || '';
const sign = v => crypto.createHmac('sha256', secret()).update(v).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
export const configured = () => secret().length >= 16 && (process.env.ADMIN_PASSWORD || '').length >= 8;
export const checkPassword = p => configured() && typeof p === 'string' && same(sign(p), sign(process.env.ADMIN_PASSWORD));
export const makeToken = () => { const exp = String(Date.now() + 1000*60*60*12); return exp + '.' + sign(exp); };
export async function isAdmin() {
  if (!configured()) return false;
  const [exp, mac] = ((await cookies()).get('admin')?.value || '').split('.');
  return Boolean(mac) && same(mac, sign(exp)) && Number(exp) > Date.now();
}
