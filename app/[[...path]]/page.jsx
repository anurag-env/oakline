import { notFound } from 'next/navigation';
import { getContent } from '../../lib/db.js';
import cfg from '../../lib/config.js';
import Client from './Client.jsx';

export const dynamic = 'force-dynamic';

const itemById = (content, id) => content.items.find(x => x.id === id);

export default async function Page({ params }) {
  const path = (await params).path || [];
  const content = JSON.parse(JSON.stringify(await getContent()));
  const [p, id] = path;
  const known = ['', 'list', 'about', 'contact', cfg.kind === 'shop' ? 'cart' : 'book', 'faqs', 'terms', 'privacy', 'shipping', 'returns'];
  const ok = path.length < 2 ? known.includes(p || '') : p === 'item' && path.length === 2 && Boolean(itemById(content, id));
  if (!ok) notFound();
  return <Client content={content} path={path.join('/')} />;
}

export async function generateMetadata({ params }) {
  const path = (await params).path || [];
  const [p, id] = path;
  const content = JSON.parse(JSON.stringify(await getContent()));
  const s = content.settings;
  const name = s.name || cfg.name;
  const tag = s.tagline || cfg.tag;
  const known = ['', 'list', 'about', 'contact', cfg.kind === 'shop' ? 'cart' : 'book', 'faqs', 'terms', 'privacy', 'shipping', 'returns'];
  const isKnown = path.length < 2 ? known.includes(p || '') : p === 'item' && path.length === 2 && Boolean(itemById(content, id));
  if (!isKnown) {
    return { title: 'Page not found', robots: { index: false, follow: false } };
  }
  if (!p) {
    return {
      title: { absolute: `${name} | ${tag}` },
      description: s.heroSub || cfg.hero[1],
    };
  }
  if (p === 'list') {
    return {
      title: cfg.kind === 'shop' ? 'Shop' : 'Services',
      description: s.tagline || cfg.tag,
    };
  }
  if (p === 'item') {
    const it = itemById(content, id);
    return {
      title: it ? it.name : 'Not found',
      description: it ? it.desc || s.heroSub || cfg.hero[1] : s.heroSub || cfg.hero[1],
    };
  }
  if (p === 'cart') return { title: 'Your cart', description: s.heroSub || cfg.hero[1] };
  if (p === 'about') return { title: 'About', description: s.about || cfg.about };
  if (p === 'book') return { title: 'Book or enquire', description: s.about || cfg.about };
  if (p === 'faqs') return { title: 'FAQs', description: 'Answers about ordering, delivery, sizes and wood options at Oakline Atelier.' };
  if (p === 'terms') return { title: 'Terms & Conditions', description: 'Terms that apply when you use the Oakline Atelier website or place an order.' };
  if (p === 'privacy') return { title: 'Privacy Policy', description: 'How Oakline Atelier handles the details you share through this website.' };
  if (p === 'shipping') return { title: 'Shipping & Delivery', description: 'How Oakline Atelier orders are confirmed and delivered.' };
  if (p === 'returns') return { title: 'Returns & Refunds', description: 'What to do if something is not right with your Oakline Atelier order.' };
  return { title: 'Contact', description: s.heroSub || cfg.hero[1] };
}
