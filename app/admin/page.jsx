'use client';
import Admin from '../../components/Admin.jsx';
import cfg from '../../lib/config.js';
async function call(url, opt) {
  const r = await fetch(url, opt), j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Request failed'), { status:r.status });
  return j;
}
const json = (method, body) => ({ method, headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) });
const api = {
  login: password => call('/api/login', json('POST', { password })),
  logout: () => call('/api/login', { method:'DELETE' }),
  load: () => call('/api/content'),
  save: content => call('/api/content', json('PUT', content)),
  upload: file => { const f = new FormData(); f.append('file', file); return call('/api/upload', { method:'POST', body:f }); },
  orders: async () => (await call('/api/orders')).orders,
  status: (id, status) => call('/api/orders', json('PATCH', { id, status })),
};
export default function Page() { return <Admin cfg={cfg} api={api} siteHref="/" />; }
