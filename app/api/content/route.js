import { NextResponse } from 'next/server';
import { isAdmin } from '../../../lib/auth.js';
import { db, getContentStrict, hasDb } from '../../../lib/db.js';
import { clean } from '../../../lib/content.js';
import { readJsonBody, HttpError } from '../../../lib/http.js';
import { logError } from '../../../lib/log.js';
const error = (message, status) => NextResponse.json({ error: message }, { status });
const no = () => error('Please log in', 401);
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!await isAdmin()) return no();
  if (!hasDb()) return error('Database is not configured. Add MONGODB_URI on the server.', 503);
  try {
    // Never hand the admin editable starter content when the real document could not be read.
    return NextResponse.json({ content: await getContentStrict(), database: true });
  } catch (e) {
    logError('content.read', e);
    return error('Could not load content right now. Nothing was changed.', 503);
  }
}
export async function PUT(req) {
  if (!await isAdmin()) return no();
  if (!hasDb()) return error('Database is not configured. Add MONGODB_URI on the server.', 503);
  let body;
  try { body = await readJsonBody(req, 512 * 1024); }
  catch (e) {
    if (e instanceof HttpError) return error(e.message, e.status);
    logError('content.body', e);
    return error('Something went wrong. Please try again.', 500);
  }
  let content;
  try { content = clean(body); }
  catch (e) {
    logError('content.clean', e);
    return error('Could not save right now. Please try again.', 500);
  }
  try {
    const r = await (await db()).collection('content').replaceOne({ _id:'main' }, content, { upsert:true });
    if (!r.acknowledged) throw new Error('Write was not acknowledged');
    return NextResponse.json({ ok:true });
  } catch (e) {
    logError('content.save', e);
    return error('Could not save right now. Please try again.', 503);
  }
}
