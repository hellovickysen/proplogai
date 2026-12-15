import { GuideSlot } from '@/components/onboarding/WorkspaceTour';
import { headers } from 'next/headers';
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
import UpgradeCard from '@/components/ui/UpgradeCard';
import { computeAchievements } from '@/lib/achievements';
import TradeTable from '@/components/trades/TradeTable';
import PnlCalendar from '@/components/calendar/PnlCalendar';
import DashboardShareMenu from '@/components/dashboard/DashboardShareMenu';
import DisciplineCards from '@/components/dashboard/DisciplineCards';
import ReferralCapture from '@/components/referrals/ReferralCapture';
import { notify, TYPES } from '@/lib/notifications';
import { applyAccountFilter } from '@/lib/accounts';
import { readAnalyticsAccountScope } from '@/lib/analytics-account-scope.mjs';
import DashboardPattern from '@/components/dashboard/DashboardPattern';
import { PURCHASE_LABELS, recentPropActivity } from '@/lib/prop-expense-activity.mjs';

export const dynamic = 'force-dynamic';

const recentActivityLimit = 5;
const expenseDateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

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

function DashboardSectionLink({ href, label }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="inline-grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-cyan-300 transition-colors hover:border-cyan-400/30 hover:bg-cyan-400/10"
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </Link>
  );
}

export default async function DashboardPage() {
  const demo = headers().has('x-workspace-demo');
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
  if (!demo && process.env.JOURNAL_TIPS_ENABLED==='true') {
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
  const netPnl = fmtMoney(s.net);

  // User profile for share cards
  const { data: userProfile } = await supabase
    .from('user_preferences')
    .select('avatar_url, full_name')
    .eq('user_id', user.id)
    .maybeSingle();
  const series = equitySeries(list);
  const chartData = equityChartData(list);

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
  if (!demo && earnedAchievements.length > 0) {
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

  // Keep the totals queries narrow and limit the activity details to five rows from each table.
  const [expenseTotals, payoutTotals, latestExpenses, latestPayouts] = await Promise.all([
    supabase.from('expenses').select('total_cost').eq('user_id', user.id),
    supabase.from('payouts').select('amount').eq('user_id', user.id),
    supabase.from('expenses').select('id, firm_name, purchase_type, total_cost, expense_date, created_at')
      .eq('user_id', user.id)
      .order('expense_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }).limit(recentActivityLimit),
    supabase.from('payouts').select('id, firm_name, amount, payout_date, created_at')
      .eq('user_id', user.id)
      .order('payout_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }).limit(recentActivityLimit),
  ]);
  const { data: expenseRows, error: expError } = expenseTotals;
  const { data: payoutRows, error: payError } = payoutTotals;
  if (expError) console.error('expenses error', expError);
  if (payError) console.error('payouts error', payError);
  const activityError = latestExpenses.error || latestPayouts.error;
  if (activityError) console.error('recent prop firm activity error', activityError);
  const activity = recentPropActivity(latestExpenses.data || [], latestPayouts.data || [], recentActivityLimit);
  const totalExpense = (expenseRows || []).reduce((a, e) => a + (Number(e.total_cost) || 0), 0);
  const totalPayout = (payoutRows || []).reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const expenseNet = totalPayout - totalExpense;
  const hasExpenseData = (expenseRows && expenseRows.length > 0) || (payoutRows && payoutRows.length > 0);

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
      {!demo && <ReferralCapture />}
      <header className="ws-hero">
        <div className="ws-hero-copy">
          <p className="ws-account"><i aria-hidden="true" />{accountName || 'All accounts'}</p>
          <h1>Dashboard</h1>
          <p className="ws-today">Today’s P&amp;L <strong className={pnlResult(todayPnl).text}>{fmtMoney(todayPnl)}</strong></p>
        </div>
        <DashboardPattern />
        <div className="ws-hero-actions">
          <span data-tour="share-btn">
            <DashboardShareMenu dailyData={dailyShareData} totalData={totalShareData} hasTodayTrades={todayTrades.length > 0} />
          </span>
          <Link data-tour="new-trade" href="/dashboard/trades/new" className="ws-primary ws-icon-action" aria-label="New trade" title="New trade">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Link>
        </div>
      </header>

      <GuideSlot />
      {prompt}
      <dl className="ws-metrics" aria-label="Account performance">
        <div className="ws-net-pnl">
          <dt>Net P&amp;L</dt>
          <dd className={pnlResult(s.net).text} style={{ '--net-pnl-length': Math.max(6, netPnl.length) }}>{netPnl}</dd>
        </div>
        <Stat label="Win rate" value={s.winRate.toFixed(0) + '%'} />
        <Stat label="Profit factor" value={s.n === 0 ? '0.00' : s.profitFactor === null ? '—' : s.profitFactor.toFixed(2)} />
        <Stat label="Expectancy" value={fmtMoney(s.n > 0 ? s.net / s.n : 0)} tone={pnlResult(s.n > 0 ? s.net / s.n : null).text} />
        <Stat label="Trades" value={String(s.n)} />
      </dl>

      {/* ─── 2-column layout on desktop ─── */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Left column: Equity and recent trades */}
        <div className="min-w-0 space-y-6">
          <div className="ws-panel">
            <EquityChart data={chartData} />
          </div>

          <div className="ws-panel">
            <div className="mb-4 flex items-center justify-between">
              <div data-tour="recent-trades" className="font-display text-base font-semibold">Recent trades</div>
              <DashboardSectionLink href="/dashboard/trades" label="View all trades" />
            </div>
            <TradeTable rows={recent} compact totalCount={list.length} />
          </div>
        </div>

        {/* Right column: Calendar + Expenses */}
        <div className="min-w-0 space-y-6">
          <div className="ws-panel">
            <PnlCalendar trades={list} monthPnl={monthPnl} />
          </div>

          {/* Expense Summary */}
          {(hasExpenseData || s.n === 0) && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base">&#128179;</span>
                  <div className="font-display text-sm font-semibold">Prop firm expenses</div>
                </div>
                <DashboardSectionLink href="/dashboard/prop-expenses" label="View prop firm expenses" />
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-1.5 min-[420px]:gap-2">
                {[
                  { label: 'Spent', value: -totalExpense },
                  { label: 'Payouts', value: totalPayout },
                  { label: 'Net P&L', value: expenseNet, indicator: true },
                ].map(({ label, value, indicator }) => {
                  const tone = pnlResult(value);
                  return (
                    <div key={label} className={'min-w-0 rounded-lg border px-1.5 py-2 min-[420px]:p-2.5 ' + tone.surface}>
                      <dt className="flex items-center justify-between gap-1 font-mono text-[10px] uppercase leading-tight text-white/45">
                        {label}
                        {indicator && <span aria-hidden="true" className={'size-1.5 shrink-0 rounded-full bg-current ' + tone.text} />}
                      </dt>
                      <dd className={'mt-1 break-words font-display text-xs font-bold min-[420px]:text-sm xl:text-base ' + tone.text}>{fmtMoney(value)}</dd>
                    </div>
                  );
                })}
              </dl>
              <section className="mt-4 border-t border-white/10 pt-3" aria-labelledby="prop-firm-recent-activity">
                <h2 id="prop-firm-recent-activity" className="font-display text-sm font-semibold">Recent activity</h2>
                {activityError ? (
                  <p className="mt-2 text-xs text-white/55">Recent activity couldn’t load.</p>
                ) : activity.length === 0 ? (
                  <p className="mt-2 text-xs text-white/55">No expense or payout activity yet.</p>
                ) : (
                  <ol className="mt-1 divide-y divide-white/5">
                    {activity.map(item => {
                      const payout = item.type === 'payout';
                      const amount = payout ? Number(item.amt) : -Number(item.amt);
                      const label = payout ? 'Payout' : (PURCHASE_LABELS[item.purchase_type] || item.purchase_type || 'Expense');
                      return (
                        <li key={item.type + '-' + item.id} className="flex items-center justify-between gap-2 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{item.firm_name}</p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-white/55">
                              <span className="capitalize">{label}</span>
                              {item.date && <><span aria-hidden="true">·</span><time dateTime={item.date}>{expenseDateFormat.format(new Date(item.date))}</time></>}
                            </p>
                          </div>
                          <span className={'shrink-0 font-mono text-xs font-semibold ' + pnlResult(amount).text}>{fmtMoney(amount)}</span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
      {/* Rulebook Discipline — full width */}
      {disciplineStats.totalTrades > 0 && (
        <div className="mb-6">
          <DisciplineCards stats={disciplineStats} weeklyScore={weeklyScore} achievements={achievements} />
        </div>
      )}

    </div>
  );
}
