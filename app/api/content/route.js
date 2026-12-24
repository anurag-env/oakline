import { NextResponse } from 'next/server';
import { isAdmin } from '../../../lib/auth.js';
import { db, getContentStrict, hasDb } from '../../../lib/db.js';
import { clean } from '../../../lib/content.js';
const no = () => NextResponse.json({ error:'Please log in' }, { status:401 });
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!await isAdmin()) return no();
  if (!hasDb()) return NextResponse.json({ error:'Database is not configured. Add MONGODB_URI on the server.' }, { status:503 });
  try {
    // Never hand the admin editable starter content when the real document could not be read.
    return NextResponse.json({ content: await getContentStrict(), database: true });
  } catch (e) {
    console.error('Content read failed:', e.message);
    return NextResponse.json({ error:'Could not load content right now. Nothing was changed.' }, { status:503 });
  }
}
export async function PUT(req) {
  if (!await isAdmin()) return no();
  if (!hasDb()) return NextResponse.json({ error:'Database is not configured. Add MONGODB_URI on the server.' }, { status:503 });
  try {
    const content = clean(await req.json());
    const r = await (await db()).collection('content').replaceOne({ _id:'main' }, content, { upsert:true });
    if (!r.acknowledged) throw new Error('Write was not acknowledged');
    return NextResponse.json({ ok:true });
  } catch (e) {
    console.error('Content save failed:', e.message);
    return NextResponse.json({ error:'Could not save right now. Please try again.' }, { status:503 });
  }
}
