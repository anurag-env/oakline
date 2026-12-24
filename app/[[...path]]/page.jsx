import { notFound } from 'next/navigation';
import { getContent } from '../../lib/db.js';
import cfg from '../../lib/config.js';
import Client from './Client.jsx';
export const dynamic = 'force-dynamic';
export default async function Page({ params }) {
  const path = (await params).path || [];
  const content = JSON.parse(JSON.stringify(await getContent()));
  const [p, id] = path;
  const known = ['', 'list', 'about', 'contact', cfg.kind==='shop' ? 'cart' : 'book'];
  const ok = path.length < 2 ? known.includes(p || '') : p === 'item' && path.length === 2 && content.items.some(x => x.id === id);
  if (!ok) notFound();
  return <Client content={content} path={path.join('/')} />;
}
