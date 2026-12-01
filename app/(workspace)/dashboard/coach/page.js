import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getUserAccess } from '@/lib/plans';
import { computePersona, computeStreaks } from '@/lib/persona';
import { coachSessions } from '@/lib/coach-review.mjs';
import PropolCoachHub from '@/components/coach/PropolCoachHub';
import BetaFeatureWarning from '@/components/ui/BetaFeatureWarning';
import UpgradeCard from '@/components/ui/UpgradeCard';

export const dynamic = 'force-dynamic';

function LoadError() {
  return <div className="ws-page">
    <h1>Propol AI Coach</h1>
    <section className="ws-panel mt-5" role="alert">
      <p>Your journal could not be loaded.</p>
      <a className="mt-3 inline-block text-cyan-300 underline" href="/dashboard/coach">Try again</a>
    </section>
  </div>;
}

export default async function CoachPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const insights = (type, fields, options) => supabase.from('ai_insights')
    .select(fields, options).eq('user_id', user.id).eq('type', type);
  // The generator reads this trader's whole journal. Existing reports have no account ID.
  const [trades, reports, analyses, coachUsage, analysisUsage, access] = await Promise.all([
    supabase.from('trades')
      .select('id, pair, direction, pnl, setup, setup_followed, no_setup_reason, session, trade_date, created_at', { count: 'exact' })
      .eq('user_id', user.id).order('trade_date', { ascending: false }).order('created_at', { ascending: false }).limit(200),
    insights('coach_report', 'id, summary, mistakes, severity, created_at').order('created_at', { ascending: false }).limit(12),
    insights('trade_analysis', 'id, trade_id, summary, mistakes, severity, created_at').order('created_at', { ascending: false }).limit(50),
    insights('coach_report', 'id', { count: 'exact', head: true }).gte('created_at', monthStart),
    insights('trade_analysis', 'id', { count: 'exact', head: true }).gte('created_at', monthStart),
    getUserAccess(supabase, user),
  ]);
  if ([trades, reports, analyses, coachUsage, analysisUsage].some(result => result.error)) return <LoadError />;

  const recentTrades = trades.data || [];
  let journals = {};
  if (recentTrades.length) {
    const result = await supabase.from('journal_entries').select('trade_id, emotions, confidence, note, lesson, tags')
      .eq('user_id', user.id).in('trade_id', recentTrades.map(trade => trade.id));
    if (result.error) return <LoadError />;
    journals = Object.fromEntries((result.data || []).map(entry => [entry.trade_id, entry]));
  }

  const coachLimit = access.limit('coach_report');
  const analysisLimit = access.limit('ai_analysis');
  const canReview = access.canUse('coach_report');
  return <PropolCoachHub
    reports={reports.data || []} analyses={analyses.data || []} tradeCount={trades.count ?? recentTrades.length}
    persona={computePersona(recentTrades, journals)} streaks={computeStreaks(recentTrades)} sessions={coachSessions(recentTrades)}
    coachUsed={coachUsage.count ?? 0} coachLimit={Number.isFinite(coachLimit) ? coachLimit : null}
    analysisUsed={analysisUsage.count ?? 0} analysisLimit={Number.isFinite(analysisLimit) ? analysisLimit : null}
    canReview={canReview} planAccess={access.toJSON()}>
    {access.showWarning('coach_report') && <BetaFeatureWarning feature="coach_report" featureLabel="Propol AI Coach" />}
    {!canReview && <UpgradeCard feature="coach_report" featureLabel="Propol AI Coach" />}
  </PropolCoachHub>;
}
