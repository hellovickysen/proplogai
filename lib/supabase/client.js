import { workspaceFetch } from '@/lib/onboarding/demo-fetch';
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('Missing Supabase environment variables: NEXT_PUBLIC_SUPABASE_URL and/or NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo') && window.location.pathname.startsWith('/dashboard')) {
    const currentDemo = () => new URLSearchParams(window.location.search).get('demo');
    return createBrowserClient(url, key, {global:{fetch:workspaceFetch(window.location.origin,currentDemo)}});
  }
  return createBrowserClient(url, key);
}
