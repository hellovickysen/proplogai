import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { getDemo, readDemo } from '@/lib/onboarding/demo-workspace';
import { demoCookie, validDemo } from '@/lib/onboarding/session.mjs';

export const dynamic = 'force-dynamic';

async function member() {
  const { data } = await createClient().auth.getUser();
  return data.user?.id;
}

export async function POST(request) {
  const owner = await member();
  if (!owner) return new Response(null,{status:401});
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null,{status:415});
  const body = await request.json().catch(() => null);
  if (!body || body.owner !== owner) return new Response(null,{status:400});
  const store = cookies();
  if (body.action === 'start') {
    const id = randomUUID();
    store.set(demoCookie, id + '.' + owner, {
      path:'/', httpOnly:true, secure:process.env.NODE_ENV === 'production', sameSite:'lax', maxAge:3600
    });
    return Response.json({id});
  }
  if (body.action !== 'end') return new Response(null,{status:400});
  if (validDemo(store.get(demoCookie)?.value, body.id, owner)) store.delete(demoCookie);
  return new Response(null,{status:204});
}

export async function GET(request) {
  const owner = await member();
  if (!owner) return new Response(null,{status:401});
  const params = new URL(request.url).searchParams;
  const session = getDemo(params.get('demo'),owner);
  if (!session) return Response.json({message:'This demo has ended.'},{status:410});
  return readDemo(session,params.get('table'),params,request.headers,request.method);
}

export const HEAD = GET;
