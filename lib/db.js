import { MongoClient } from 'mongodb';
import cfg from './config.js';
import { seed } from './content.js';
export const hasDb = () => Boolean(process.env.MONGODB_URI);
export async function db() {
  if (!hasDb()) throw new Error('MONGODB_URI is not set');
  if (!globalThis._mongo) {
    globalThis._mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 }).connect()
      .catch(e => { globalThis._mongo = null; throw e; });
  }
  return (await globalThis._mongo).db(process.env.MONGODB_DB || cfg.id);
}
// The public site still opens with starter content if the database is not reachable.
export async function getContent() {
  const base = seed();
  if (!hasDb()) return base;
  try {
    const doc = await (await db()).collection('content').findOne({ _id: 'main' });
    return doc ? { settings:{ ...base.settings, ...doc.settings }, items:doc.items, reviews:doc.reviews, images:doc.images } : base;
  } catch (e) { console.error('Database error:', e.message); return base; }
}
