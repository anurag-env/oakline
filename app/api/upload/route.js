import { NextResponse } from 'next/server';
import { isAdmin } from '../../../lib/auth.js';
import { db } from '../../../lib/db.js';
import { checkRateLimit } from '../../../lib/rate-limit.js';
function type(b) {
  if (b[0]===0xff && b[1]===0xd8) return 'image/jpeg';
  if (b.subarray(0,4).toString('hex')==='89504e47') return 'image/png';
  if (b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP') return 'image/webp';
  return null;
}
export async function POST(req) {
  if (!await isAdmin()) return NextResponse.json({ error:'Please log in' }, { status:401 });
  let limit;
  try { limit = await checkRateLimit(req, 'upload', 20); }
  catch (e) { console.error('Rate limit failed:', e.message); return NextResponse.json({ error:'Service temporarily unavailable. Please try again.' }, { status:503 }); }
  if (!limit.allowed) return NextResponse.json({ error:'Too many uploads. Try again later.' }, { status:429, headers:{ 'Retry-After': String(limit.retryAfter) } });
  try {
    const file = (await req.formData()).get('file');
    if (!file || typeof file === 'string') return NextResponse.json({ error:'No file' }, { status:400 });
    if (file.size > 4*1024*1024) return NextResponse.json({ error:'Image must be under 4 MB' }, { status:413 });
    const data = Buffer.from(await file.arrayBuffer()), mime = type(data);
    if (!mime) return NextResponse.json({ error:'Only JPG, PNG or WEBP' }, { status:415 });
    const r = await (await db()).collection('images').insertOne({ data, mime, at:new Date() });
    if (!r.acknowledged || !r.insertedId) throw new Error('Upload was not acknowledged');
    return NextResponse.json({ url:'/api/img/' + r.insertedId });
  } catch (e) { return NextResponse.json({ error:'Upload failed: ' + e.message }, { status:500 }); }
}
