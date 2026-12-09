import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

async function save(email) {
  if (process.env.NODE_ENV === 'development') {
    const dir = join(process.cwd(), '.redwick-local');
    await mkdir(dir, {recursive:true, mode:0o700});
    const key = createHash('sha256').update(email).digest('hex');
    try {
      await writeFile(join(dir, key+'.json'), JSON.stringify({email, created_at:new Date()}),
        {flag:'wx', mode:0o600});
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    return;
  }
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY,
    {auth:{persistSession:false, autoRefreshToken:false}});
  const {error} = await db.from('redwick_waitlist').upsert({email}, {onConflict:'email', ignoreDuplicates:true});
  if (error) throw error;
}

export async function POST(request) {
  const invalid = () => NextResponse.json({saved:false}, {status:400});
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json' ||
      Number(request.headers.get('content-length')) > 1024) return invalid();
  const data = await request.json().catch(()=>null);
  if (typeof data?.email !== 'string') return invalid();
  const email = data.email.trim().toLowerCase();
  if (email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return invalid();
  try {
    await save(email);
    return NextResponse.json({saved:true});
  } catch {
    return NextResponse.json({saved:false}, {status:503});
  }
}
