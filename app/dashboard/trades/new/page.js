import StudioSurface from '@/components/layout/StudioSurface';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import TradeForm from '@/components/trades/TradeForm';
import { getUserAccess } from '@/lib/plans';
import { getAccounts, getActiveAccountId } from '@/lib/accounts';

export const dynamic = 'force-dynamic';

export default async function NewTradePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: prefs } = await supabase
    .from('user_preferences')
    .select('custom_emotions, custom_tags, default_confidence, custom_setups')
    .eq('user_id', user.id)
    .maybeSingle();

  // Fetch rulebook setups for the trade form
  const { data: setups } = await supabase
    .from('setups')
    .select('id, name, direction, is_default, is_active')
    .eq('user_id', user.id)
    .order('sort_order', { ascending: true });

  // Multi-account: fetch accounts for Elite users
  const access = await getUserAccess(supabase, user);
  let tradeAccounts = [];
  let activeAccountId = null;
  if (access.canUse('multi_account')) {
    tradeAccounts = await getAccounts(supabase, user.id);
    if (tradeAccounts.length > 0) {
      activeAccountId = await getActiveAccountId(supabase, user.id);
    }
  }

  return (
    <StudioSurface kind="journal">
      <div className="px-4 py-6 sm:px-6 sm:py-8">
      <div className="studio-mast flex items-center gap-3">
        <Link href="/dashboard/trades" aria-label="Back to trades" className="studio-back grid h-10 w-10 place-items-center rounded-lg border border-white/10 bg-white/5 text-white/60">&larr;</Link>
        <h1 className="font-display text-2xl font-bold">Log new trade</h1>
      </div>
      <TradeForm mode="create" prefs={prefs} setups={setups || []} accounts={tradeAccounts} activeAccountId={activeAccountId} />
    </div>
    </StudioSurface>
  );
}
