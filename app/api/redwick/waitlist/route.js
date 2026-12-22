import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { waitlistDB } from '@/lib/redwick/db';
import { normalizeAttribution } from '@/lib/redwick/attribution.mjs';
import { NextResponse } from 'next/server';

async function save(email,request,attribution,consentScope) {
  if (process.env.NODE_ENV === 'development') {
    const dir = join(process.cwd(), '.redwick-local');
    await mkdir(dir, {recursive:true, mode:0o700});
    const key = createHash('sha256').update(email).digest('hex');
    try {
      await writeFile(join(dir, key+'.json'), JSON.stringify({email, created_at:new Date(), attribution, marketing_scope:consentScope}),
        {flag:'wx', mode:0o600});
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    return;
  }
  const address = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  const bucket = createHash('sha256').update(process.env.SUPABASE_SERVICE_ROLE_KEY + ':' + address).digest('hex');
  const {data,error} = await waitlistDB().rpc('join_redwick_waitlist_with_consent',{subscriber:email,source_hash:bucket,attribution_source:attribution.source,attribution_medium:attribution.medium,attribution_campaign:attribution.campaign,consent_scope:consentScope});
  if (error) throw error;
  return data;
}

export async function POST(request) {
  if (process.env.VERCEL_ENV==='preview') return NextResponse.json({saved:false},{status:403});
  if (process.env.REDWICK_SALES_OPEN === 'true') return NextResponse.json({saved:false},{status:410});
  const invalid = () => NextResponse.json({saved:false}, {status:400});
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json' ||
      Number(request.headers.get('content-length')) > 1024) return invalid();
  const data = await request.json().catch(()=>null);
  if (typeof data?.email !== 'string') return invalid();
  const email = data.email.trim().toLowerCase();
  if (email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return invalid();
  const consentScope = data.emailConsent === 'updates_v1' ? 'updates_v1' : 'launch_only';
  try {
    if (await save(email,request,normalizeAttribution(data.attribution),consentScope) === false) return NextResponse.json({saved:false},{status:429});
    return NextResponse.json({saved:true});
  } catch {
    return NextResponse.json({saved:false}, {status:503});
  }
}
