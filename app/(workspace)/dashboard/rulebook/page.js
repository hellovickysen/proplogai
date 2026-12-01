import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import RulebookDisciplinePage from '@/components/rulebook/RulebookDisciplinePage';
import { readAnalyticsAccountScope } from '@/lib/analytics-account-scope.mjs';
import { rulebookDate } from '@/lib/rulebook-history.mjs';

export const dynamic = 'force-dynamic';

export default async function RulebookRoute() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');
  const scope = await readAnalyticsAccountScope(supabase, user);
  if (scope.error) {
    return <div className="ws-page"><h1>Rulebook</h1><p role="alert" className="ws-panel mt-5">{scope.error}</p></div>;
  }

  let rulesQuery = supabase
    .from('rulebook_rules')
    .select('id, account_id, rule_key, rule_type, category, title, value, unit, guidance, enabled, metadata, sort_order, created_at, updated_at')
    .eq('user_id', user.id);
  rulesQuery = scope.activeAccountId ? rulesQuery.or('account_id.is.null,account_id.eq.' + scope.activeAccountId) : rulesQuery.is('account_id', null);
  const { data: rules, error: rulesError } = await rulesQuery.order('category', { ascending: true }).order('sort_order', { ascending: true });

  if (rulesError) {
    return (
      <div className="px-4 py-8 sm:px-6">
        <h1 className="font-display text-2xl font-bold">Rulebook</h1>
        <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-500/[0.05] p-6 text-center">
          <p role="alert" className="text-sm text-rose-300">Your rules could not be loaded. Refresh to try again.</p>
        </div>
      </div>
    );
  }

  return <RulebookDisciplinePage key={scope.activeAccountId || 'global'} rules={rules || []}
    accountId={scope.activeAccountId} accountName={scope.accountName} initialDate={rulebookDate()} />;
}
