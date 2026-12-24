import { ObjectId } from 'mongodb';
import { db } from '../../../../lib/db.js';
export async function GET(_req, { params }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id)) return new Response('Not found', { status:404 });
  try {
    const img = await (await db()).collection('images').findOne({ _id:new ObjectId(id) });
    if (!img) return new Response('Not found', { status:404 });
    return new Response(img.data.buffer, { headers:{ 'Content-Type':img.mime, 'X-Content-Type-Options':'nosniff', 'Cache-Control':'public, max-age=31536000, immutable' } });
  } catch { return new Response('Unavailable', { status:503 }); }
}
