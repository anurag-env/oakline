import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { db } from '../../../../lib/db.js';
import { logError } from '../../../../lib/log.js';
const error = (message, status) => NextResponse.json({ error: message }, { status });
export async function GET(_req, { params }) {
  const id = (await params)?.id;
  if (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id)) return error('Not found', 404);
  try {
    const img = await (await db()).collection('images').findOne({ _id:new ObjectId(id) });
    if (!img) return error('Not found', 404);
    return new Response(img.data.buffer, { headers:{ 'Content-Type':img.mime, 'X-Content-Type-Options':'nosniff', 'Cache-Control':'public, max-age=31536000, immutable' } });
  } catch (e) {
    logError('img.read', e);
    return error('Unavailable', 503);
  }
}
