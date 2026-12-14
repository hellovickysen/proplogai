import JournalMoment from '@/components/dashboard/JournalMoment';
import ReminderChoice from '@/components/dashboard/ReminderChoice';
import { readJournalOnboarding } from '@/lib/journal-onboarding';
import { remindersReady } from '@/lib/journal-tip-worker.mjs';
import { journalMoment } from '@/lib/journal-moments.mjs';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { computeStats, equitySeries, equityChartData, fmtMoney, num, getTradingDate, pnlResult } from '@/lib/stats';
import EquityChart from '@/components/dashboard/EquityChart';
import { computeDisciplineStats, computeWeeklyScore, computeEliteWeekStreak } from '@/lib/discipline';
import { getUserAccess } from '@/lib/plans';
import UpgradeCard from '@/components/ui/UpgradeCard';
import { computeAchievements } from '@/lib/achievements';
import TradeTable from '@/components/trades/TradeTable';
import PnlCalendar from '@/components/calendar/PnlCalendar';
import DashboardShareMenu from '@/components/dashboard/DashboardShareMenu';
import BlurGate from '@/components/ui/BlurGate';
import DisciplineCards from '@/components/dashboard/DisciplineCards';
import ReferralCapture from '@/components/referrals/ReferralCapture';
import BetaNotice from '@/components/ui/BetaNotice';
import { notify, TYPES } from '@/lib/notifications';
import DailyCoachingCard from '@/components/coach/DailyCoachingCard';
import { computePersona } from '@/lib/persona';
import { applyAccountFilter } from '@/lib/accounts';
import { readAnalyticsAccountScope } from '@/lib/analytics-account-scope.mjs';
import WorkspaceParticles from '@/components/dashboard/WorkspaceParticles';

export const dynamic = 'force-dynamic';

const gradientText = { background: 'linear-gradient(120deg,#a78bfa,#22d3ee)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };

function EquityCurve({ series }) {
  if (!series || series.length < 2) {
    return (
      <div className="flex h-[140px] sm:h-[200px] items-center justify-center text-sm text-white/55">
        Log at least two trades to see your equity curve.
      </div>
    );
  }
  const w = 800;
  const h = 200;
  const pad = 10;
  const min = Math.min(0, ...series);
  const max = Math.max(0, ...series);
  const range = max - min || 1;
  const stepX = (w - pad * 2) / (series.length - 1);
  const pts = series.map((v, i) => [pad + i * stepX, pad + (h - pad * 2) * (1 - (v - min) / range)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ' L ' + pts[pts.length - 1][0].toFixed(1) + ' ' + (h - pad) + ' L ' + pts[0][0].toFixed(1) + ' ' + (h - pad) + ' Z';
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-[140px] sm:h-[200px] w-full">
      <defs>
        <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.4" />
          <stop offset="1" stopColor="#22d3ee" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="eql" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#eq)" />
      <path d={line} fill="none" stroke="url(#eql)" strokeWidth="2.5" />
    </svg>
  );
}

function Stat({ label, value, tone }) {
  return <div><dt>{label}</dt><dd className={tone}>{value}</dd></div>;
}

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Multi-account: get active account filter
  const scope = await readAnalyticsAccountScope(supabase, user);
  if (scope.error) return <div className="ws-page"><h1>Dashboard</h1><p role="alert">{scope.error}</p></div>;
  const { activeAccountId, accountName } = scope;

  let tradesQuery = supabase
    .from('trades')
    .select('id, user_id, account_id, pair, direction, pnl, setup, setup_id, setup_followed, no_setup_reason, timeframe, session, trade_date, closed_at, created_at, entry_price, exit_price, journal_entries(user_id, created_at, emotions, note, lesson, screenshot_url, screenshot_urls, confidence)')
    .eq('user_id', user.id);
  tradesQuery = applyAccountFilter(tradesQuery, activeAccountId);
  const { data: trades, error: tradesError } = await tradesQuery
    .order('trade_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (tradesError) {
    return (
      <div className="px-4 py-8 sm:px-6">
        <h1 className="font-display text-2xl font-bold">Dashboard</h1>
        <div className="mt-6 rounded-2xl border border-red-400/20 bg-red-500/[0.05] p-6 text-center">
          <p className="text-sm text-red-400">Something went wrong loading your data. Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  let moment=null,choice=null;
  if (process.env.JOURNAL_TIPS_ENABLED==='true') {
    const onboarding=await readJournalOnboarding(user.id);
    const offer=onboarding?.offer && remindersReady(process.env) && user.email!==process.env.ADMIN_EMAIL;
    let journalAccount=activeAccountId;
    let label=accountName;
    if (!activeAccountId && (trades?.length || offer)) {
      const {data:owned}=await supabase.from('accounts').select('id,is_primary,name')
        .eq('user_id',user.id).eq('is_archived',false).limit(2);
      if (owned?.length===1 && owned[0].is_primary) {
        journalAccount=owned[0].id;
        label=owned[0].name;
      }
    }
    if (offer && journalAccount)choice=<ReminderChoice owner={user.id} account={journalAccount} name={label} />;
    if (onboarding?.inApp && (journalAccount || !trades?.length)) {
      moment=journalMoment(trades || [],user.id,journalAccount,user.created_at,Date.now(),onboarding.newSignup);
    }
  }
  const prompt=<>{choice}{moment && <JournalMoment key={moment.kind} moment={moment} owner={user.id} showSettings={!choice} />}</>;

  // Enrich trades with journal data from the joined relation
  const list = (trades || []).map((t) => {
    const j = Array.isArray(t.journal_entries) ? t.journal_entries[0] : t.journal_entries;
    let _journal = null;
    if (j) {
      const urls = Array.isArray(j.screenshot_urls) ? j.screenshot_urls.filter(Boolean) : [];
      const hasImages = urls.length > 0 || (j.screenshot_url && j.screenshot_url !== '');
      _journal = {
        emotions: j.emotions || [],
        hasNote: !!(j.note && j.note.trim()),
        hasImages,
        confidence: j.confidence != null ? j.confidence : null,
      };
    }
    const { journal_entries, user_id, account_id, ...trade } = t;
    return { ...trade, _journal };
  });

  const s = computeStats(list);

  // Plan access for conditional feature display
  const access = await getUserAccess(supabase, user);
  const planAccess = access.toJSON();

  // User profile for share cards
  const { data: userProfile } = await supabase
    .from('user_preferences')
    .select('avatar_url, full_name')
    .eq('user_id', user.id)
    .maybeSingle();
  const series = equitySeries(list);
  const chartData = equityChartData(list);
  const { data: coach, error: coachError } = await supabase
    .from('ai_insights')
    .select('summary, mistakes, created_at')
    .eq('user_id', user.id)
    .eq('type', 'coach_report')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (coachError) console.error('coach insight error', coachError);

  // Persona for daily coaching card
  const journalMap = {};
  list.forEach((t) => {
    if (t._journal) {
      journalMap[t.id] = { emotions: t._journal.emotions || [], confidence: t._journal.confidence };
    }
  });
  const persona = computePersona(list, journalMap);

  // Journal entries for discipline
  const tradeIds = list.map((t) => t.id);
  let journals = [];
  if (tradeIds.length > 0) {
    const { data: jdata, error: journalError } = await supabase
      .from('journal_entries')
      .select('trade_id')
      .in('trade_id', tradeIds);
    if (journalError) console.error('journal entries error', journalError);
    journals = jdata || [];
  }

  const disciplineStats = computeDisciplineStats(list, journals);
  const weeklyScore = computeWeeklyScore(list, journals);
  const eliteWeekStreak = computeEliteWeekStreak(list, journals);
  const achievements = computeAchievements({
    totalTrades: list.length,
    journalStreak: disciplineStats.journalStreak,
    noRevengeStreak: disciplineStats.noRevengeStreak,
    setupDiscipline: disciplineStats.setupDiscipline,
    weeklyScore: weeklyScore.score,
    eliteWeekStreak,
  });

  // ── Notify on newly unlocked achievements ──
  const earnedAchievements = achievements.filter(a => a.earned);
  if (earnedAchievements.length > 0) {
    try {
      const { data: existingNotifs } = await supabase
        .from('notifications')
        .select('metadata')
        .eq('user_id', user.id)
        .eq('type', 'achievement_unlocked');
      const notifiedKeys = new Set(
        (existingNotifs || []).map(n => n.metadata?.achievement_key).filter(Boolean)
      );
      for (const a of earnedAchievements) {
        if (!notifiedKeys.has(a.key)) {
          await notify(supabase, user.id, TYPES.ACHIEVEMENT_UNLOCKED,
            a.icon + ' ' + a.name,
            a.desc,
            { achievement_key: a.key, link: '/dashboard' }
          );
        }
      }
    } catch (e) {
      // Achievement notifications should never break the dashboard
    }
  }

  // Expense summary — lightweight queries
  const { data: expenseRows, error: expError } = await supabase.from('expenses').select('total_cost').eq('user_id', user.id);
  if (expError) console.error('expenses error', expError);
  const { data: payoutRows, error: payError } = await supabase.from('payouts').select('amount').eq('user_id', user.id);
  if (payError) console.error('payouts error', payError);
  const totalExpense = (expenseRows || []).reduce((a, e) => a + (Number(e.total_cost) || 0), 0);
  const totalPayout = (payoutRows || []).reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const expenseNet = totalPayout - totalExpense;
  const hasExpenseData = (expenseRows && expenseRows.length > 0) || (payoutRows && payoutRows.length > 0);

  if (list.length === 0 && !activeAccountId) {
    return <div className="ws-page ws-dashboard">
      <ReferralCapture />
      <header className="ws-hero">
        <WorkspaceParticles />
        <div className="ws-hero-copy"><h1>Dashboard</h1><p className="ws-today">Your journal is ready for its first trade.</p></div>
        <Link href="/dashboard/trades/new" className="ws-primary">Log your first trade</Link>
      </header>
      {prompt}
    </div>;
  }

  const recent = list.slice(0, 6);

  const today = getTradingDate(); // UTC midnight = 5:30 AM IST trading day boundary
  const todayTrades = list.filter((t) => {
    const d = t.trade_date || (t.closed_at || t.created_at || '').slice(0, 10);
    return d === today;
  });
  const todayPnl = todayTrades.reduce((a, t) => a + num(t.pnl), 0);

  // Current month P&L
  const currentMonth = today.slice(0, 7); // "2026-06"
  const monthTrades = list.filter((t) => {
    const d = t.trade_date || (t.closed_at || t.created_at || '').slice(0, 10);
    return d.startsWith(currentMonth);
  });
  const monthPnl = monthTrades.reduce((a, t) => a + num(t.pnl), 0);
  const todayWins = todayTrades.filter((t) => num(t.pnl) > 0).length;
  const todayWinRate = todayTrades.length > 0 ? Math.round((todayWins / todayTrades.length) * 100) : 0;
  const todayBest = todayTrades.length > 0 ? Math.max(...todayTrades.map((t) => num(t.pnl))) : null;
  const todayWorst = todayTrades.length > 0 ? Math.min(...todayTrades.map((t) => num(t.pnl))) : null;
  const shareAvatar = userProfile?.avatar_url || null;
  const shareName = userProfile?.full_name || '';
  const singleTrade = todayTrades.length === 1 ? todayTrades[0] : null;
  const dailyShareData = { pnl: todayPnl, date: today, pair: singleTrade?.pair || null, direction: singleTrade?.direction || null, entry_price: singleTrade?.entry_price ?? null, exit_price: singleTrade?.exit_price ?? null, avatarUrl: shareAvatar, fullName: shareName };
  const totalShareData = { pnl: s.net, date: today, trades: s.n, winRate: Math.round(s.winRate), bestTrade: null, worstTrade: null, avatarUrl: shareAvatar, fullName: shareName };

  return (
    <div className="ws-page ws-dashboard">
      <ReferralCapture />
      <header className="ws-hero">
        <WorkspaceParticles />
        <div className="ws-hero-copy">
          <p className="ws-account"><i aria-hidden="true" />{accountName || 'All accounts'}</p>
          <h1>Dashboard</h1>
          <p className="ws-today">Today’s P&amp;L <strong className={pnlResult(todayPnl).text}>{fmtMoney(todayPnl)}</strong></p>
        </div>
        <div className="ws-hero-actions">
          {access.canUse('shareable_cards') ? (
            <span data-tour="share-btn"><DashboardShareMenu dailyData={dailyShareData} totalData={totalShareData} hasTodayTrades={todayTrades.length > 0} /></span>
          ) : (
            <BlurGate feature="shareable_cards" access={planAccess} compact>
              <DashboardShareMenu dailyData={dailyShareData} totalData={totalShareData} hasTodayTrades={todayTrades.length > 0} />
            </BlurGate>
          )}
          <Link data-tour="new-trade" href="/dashboard/trades/new" className="ws-primary">
            + New Trade
          </Link>
        </div>
      </header>

      {prompt}
      <dl className="ws-metrics" aria-label="Account performance">
        <Stat label="Net P&amp;L" value={fmtMoney(s.net)} tone={pnlResult(s.net).text} />
        <Stat label="Win rate" value={s.winRate.toFixed(0) + '%'} />
        <Stat label="Profit factor" value={s.profitFactor === null ? '—' : s.profitFactor.toFixed(2)} />
        <Stat label="Expectancy" value={s.n > 0 ? fmtMoney(s.net / s.n) : '—'} tone={pnlResult(s.n > 0 ? s.net / s.n : null).text} />
        <Stat label="Trades" value={String(s.n)} />
      </dl>

      {/* ─── 2-column layout on desktop ─── */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Left column: Equity + Recent Trades */}
        <div className="min-w-0 space-y-6">
          <div className="ws-panel">
            <EquityChart data={chartData} />
          </div>

          <div className="ws-panel">
            <div className="mb-4 flex items-center justify-between">
              <div data-tour="recent-trades" className="font-display text-base font-semibold">Recent trades</div>
              <Link href="/dashboard/trades" className="font-mono text-xs text-cyan-400">View all &rarr;</Link>
            </div>
            <TradeTable rows={recent} compact totalCount={list.length} />
          </div>
        </div>

        {/* Right column: Calendar + Expenses + AI Analytics */}
        <div className="min-w-0 space-y-6">
          <div className="ws-panel">
            <PnlCalendar trades={list} monthPnl={monthPnl} />
          </div>

          {/* Expense Summary */}
          {hasExpenseData && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base">&#128179;</span>
                  <div className="font-display text-sm font-semibold">Prop firm expenses</div>
                </div>
                <Link href="/dashboard/prop-expenses" className="font-mono text-xs text-cyan-400">Details &rarr;</Link>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className={'rounded-lg border p-2.5 ' + pnlResult(-totalExpense).surface}>
                  <div className="font-mono text-[10px] uppercase text-white/40">Spent</div>
                  <div className={'mt-1 font-display text-base font-bold ' + pnlResult(-totalExpense).text}>{fmtMoney(-totalExpense)}</div>
                </div>
                <div className={'rounded-lg border p-2.5 ' + pnlResult(totalPayout).surface}>
                  <div className="font-mono text-[10px] uppercase text-white/40">Payouts</div>
                  <div className={'mt-1 font-display text-base font-bold ' + pnlResult(totalPayout).text}>{fmtMoney(totalPayout)}</div>
                </div>
                <div className={'rounded-lg border p-2.5 ' + pnlResult(expenseNet).surface}>
                  <div className="flex items-center justify-between">
                    <div className="font-mono text-[10px] uppercase text-white/40">Net P&amp;L</div>
                    <span aria-hidden="true" className={'inline-block h-2 w-2 rounded-full bg-current ' + pnlResult(expenseNet).text} />
                  </div>
                  <div className={'mt-1 font-display text-base font-bold ' + pnlResult(expenseNet).text}>
                    {fmtMoney(expenseNet)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Analytics */}
          <div className="rounded-2xl border border-white/15 bg-gradient-to-b from-violet-500/10 to-cyan-500/5 p-5">
            <div className="flex items-center justify-between">
              <div className="font-display text-sm font-semibold" style={gradientText}>&#10022; AI Analytics</div>
              <Link href="/dashboard/analytics" className="flex min-h-[44px] items-center font-mono text-xs text-cyan-400">Open &rarr;</Link>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              Explore historical trade outcomes, setup patterns, and rule evidence from your logs.
            </p>
          </div>
        </div>
      </div>
      {/* Rulebook Discipline — full width */}
      {disciplineStats.totalTrades > 0 && (
        <div className="mb-6">
          <DisciplineCards stats={disciplineStats} weeklyScore={weeklyScore} achievements={achievements} />
        </div>
      )}

      {/* Daily Coaching Card */}
      {list.length >= 5 && <div className="mb-4"><DailyCoachingCard persona={persona} report={coach} /></div>}

      <BetaNotice />
    </div>
  );
}
