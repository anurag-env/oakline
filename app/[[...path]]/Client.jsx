'use client';
import { useRouter } from 'next/navigation';
import Site from '../../components/Site.jsx';
import cfg from '../../lib/config.js';
export default function Client({ content, path }) {
  const router = useRouter();
  async function send(body) {
    const r = await fetch('/api/orders', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong');
  }
  return <Site cfg={cfg} content={content} path={path} go={p => router.push('/' + p)} href={p => '/' + p} send={send} />;
}
