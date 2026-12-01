import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getUserAccess } from '@/lib/plans';
import TrophyWall from '@/components/trophies/TrophyWall';

export const dynamic = 'force-dynamic';

export default async function TrophiesPage({ searchParams }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [collection, firms, access] = await Promise.all([
    supabase.from('trophies')
      .select('id, title, category, description, file_url, firm_name, is_public, share_id, trophy_date, created_at')
      .eq('user_id', user.id)
      .order('trophy_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }),
    supabase.from('expenses').select('firm_name').eq('user_id', user.id),
    getUserAccess(supabase, user),
  ]);

  if (collection.error) return <div className="ws-page">
    <h1>Trophy Wall</h1>
    <section className="ws-panel mt-5" role="alert">
      <p>Your certificates could not be loaded.</p>
      <a className="mt-3 inline-block text-cyan-300 underline" href="/dashboard/trophies">Try again</a>
    </section>
  </div>;

  const firmNames = [...new Set((firms.data || []).map(row => row.firm_name).filter(Boolean))].sort();
  const limit = access.limit('trophy_uploads');
  return <TrophyWall trophies={collection.data || []} firmNames={firmNames}
    limit={Number.isFinite(limit) ? limit : null} initialAdd={searchParams?.action === 'add'} />;
}
