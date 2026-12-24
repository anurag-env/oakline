import { NextResponse } from 'next/server';
import { isAdmin } from '../../../lib/auth.js';
import { db, getContent, hasDb } from '../../../lib/db.js';
import { clean } from '../../../lib/content.js';
const no = () => NextResponse.json({ error:'Please log in' }, { status:401 });
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!await isAdmin()) return no();
  return NextResponse.json({ content: await getContent(), database: hasDb() });
}
export async function PUT(req) {
  if (!await isAdmin()) return no();
  try {
    const content = clean(await req.json());
    await (await db()).collection('content').replaceOne({ _id:'main' }, content, { upsert:true });
    return NextResponse.json({ ok:true });
  } catch (e) { return NextResponse.json({ error:'Could not save: ' + e.message }, { status:500 }); }
}
