import { createClient } from '@/lib/supabase/server';
import { guidePatch } from '@/lib/onboarding/guide.mjs';

export async function POST(request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null,{status:415});
  const input = await request.json().catch(() => null);
  const data = guidePatch(input);
  if (!data) return new Response(null,{status:400});
  const {auth} = createClient();
  const {data:{user}} = await auth.getUser();
  if (!user || user.id !== input.owner) return new Response(null,{status:403});
  if (Object.keys(data).every(key => user.user_metadata?.[key] === data[key])) return new Response(null,{status:204});
  const {error} = await auth.updateUser({data});
  return new Response(null,{status:error ? 503 : 204});
}
