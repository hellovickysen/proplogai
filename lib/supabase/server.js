import { createServerClient } from '@supabase/ssr';
import { getDemo, readDemo } from '@/lib/onboarding/demo-workspace';
import { cookies, headers } from 'next/headers';

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('Missing Supabase environment variables: NEXT_PUBLIC_SUPABASE_URL and/or NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }
  const cookieStore = cookies();
  const demo = headers().get('x-workspace-demo');
  const options = {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch (error) {
          // Called from a Server Component. Safe to ignore when middleware refreshes sessions.
        }
      },
    },
  };
  const client = createServerClient(url,key,options);
  if (!demo) return client;
  let verified, workspace;
  async function readWorkspace(input, init = {}) {
    const url = new URL(input);
    if (!url.pathname.startsWith('/rest/v1/')) return fetch(input,init);
    const method = init.method || 'GET';
    if (!['GET','HEAD'].includes(method)) return Response.json({message:'Demo data is read-only.'},{status:403});
    verified ??= client.auth.getUser();
    const {data} = await verified;
    const session = workspace ??= getDemo(demo,data.user?.id);
    if (!session) return Response.json({message:'This demo has ended.'},{status:410});
    return readDemo(session,url.pathname.slice(9),url.searchParams,new Headers(init.headers),method);
  }
  return createServerClient(url,key,{...options,global:{fetch:readWorkspace}});
}
