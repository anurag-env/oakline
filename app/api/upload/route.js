import { NextResponse } from 'next/server';
import { isAdmin } from '../../../lib/auth.js';
import { db } from '../../../lib/db.js';
import { checkRateLimit } from '../../../lib/rate-limit.js';
import { logError } from '../../../lib/log.js';
const MAX_FILE_BYTES = 4 * 1024 * 1024;
// Allow a little room for multipart headers so the exact file-size check below still applies.
const MAX_REQUEST_BYTES = MAX_FILE_BYTES + 64 * 1024;
const error = (message, status, headers) => NextResponse.json({ error: message }, { status, headers });
function type(b) {
  if (b[0]===0xff && b[1]===0xd8) return 'image/jpeg';
  if (b.subarray(0,4).toString('hex')==='89504e47') return 'image/png';
  if (b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP') return 'image/webp';
  return null;
}
export async function POST(req) {
  if (!await isAdmin()) return error('Please log in', 401);
  let limit;
  try { limit = await checkRateLimit(req, 'upload', 20); }
  catch (e) { logError('upload.rate_limit', e); return error('Service temporarily unavailable. Please try again.', 503); }
  if (!limit.allowed) return error('Too many uploads. Try again later.', 429, { 'Retry-After': String(limit.retryAfter) });

  const declared = Number(req.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_REQUEST_BYTES) return error('Image must be under 4 MB', 413);

  let file;
  try {
    file = (await req.formData()).get('file');
  } catch (e) {
    logError('upload.form', e);
    return error('Could not read the uploaded file.', 400);
  }
  if (!file || typeof file === 'string') return error('No file', 400);
  if (file.size > MAX_FILE_BYTES) return error('Image must be under 4 MB', 413);

  let data, mime;
  try {
    data = Buffer.from(await file.arrayBuffer());
    mime = type(data);
  } catch (e) {
    logError('upload.read', e);
    return error('Could not read the uploaded file.', 400);
  }
  if (!mime) return error('Only JPG, PNG or WEBP', 415);

  try {
    const r = await (await db()).collection('images').insertOne({ data, mime, at:new Date() });
    if (!r.acknowledged || !r.insertedId) throw new Error('Upload was not acknowledged');
    return NextResponse.json({ url:'/api/img/' + r.insertedId });
  } catch (e) {
    logError('upload.save', e);
    return error('Could not save the image right now. Please try again.', 503);
  }
}
