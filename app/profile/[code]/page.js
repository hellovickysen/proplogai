import StudioSurface from '@/components/layout/StudioSurface';
import { fmtMoney, pnlResult } from '@/lib/stats';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import PnlCalendar from '@/components/calendar/PnlCalendar';
import ProfileTradeList from '@/components/profile/ProfileTradeList';
import Link from 'next/link';
import Logo from '@/components/Logo';
import { categoryLabel, milestoneDate } from '@/lib/trophy-display';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Trader Profile — PropLogAI',
  description: 'The journal entries and milestones this trader has chosen to share.',
};

function fmtDate(d) {
  if (!d) return '';
  try { return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
  catch { return ''; }
}


export default async function PublicProfilePage({ params }) {
  const code = params.code;
  const supabase = createClient();

  // Look up user by share_code
  const { data: prefs } = await supabase
    .from('user_preferences')
    .select('user_id, share_code, show_calendar, show_trades, show_payouts, show_trophies, calendar_mode, calendar_start, calendar_end, calendar_rolling_days')
    .eq('share_code', code)
    .maybeSingle();

  if (!prefs) notFound();

  const userId = prefs.user_id;
  const { show_calendar, show_trades, show_payouts, show_trophies } = prefs;

  if (!show_calendar && !show_trades && !show_payouts && !show_trophies) {
    return (
      <StudioSurface kind="share">
        <div className="min-h-screen">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold">This profile is private</h1>
          <p className="mt-2 text-sm text-white/55">The trader hasn't shared any information publicly yet.</p>
        </div>
      </div>
      </StudioSurface>
    );
  }

  // Build date filter
  let dateFrom = null;
  if (prefs.calendar_mode === 'fixed' && prefs.calendar_start) {
    dateFrom = prefs.calendar_start;
  } else {
    const days = prefs.calendar_rolling_days || 30;
    const from = new Date();
    from.setDate(from.getDate() - days);
    dateFrom = from.toISOString().slice(0, 10);
  }
  const dateTo = prefs.calendar_mode === 'fixed' && prefs.calendar_end ? prefs.calendar_end : null;

  // Fetch data based on toggles
  let trades = [];
  let payouts = [];
  let trophies = [];

  if (show_calendar || show_trades) {
    let query = supabase
      .from('trades')
      .select(show_trades ? 'id, pair, direction, pnl, entry_price, exit_price, trade_date, session, created_at' : 'pnl, trade_date')
      .eq('user_id', userId)
      .order('trade_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (dateFrom) query = query.gte('trade_date', dateFrom);
    if (dateTo) query = query.lte('trade_date', dateTo);

    const { data } = await query;
    trades = data || [];
  }

  if (show_payouts) {
    const { data } = await supabase
      .from('payouts')
      .select('id, amount, firm_name, payout_date')
      .eq('user_id', userId)
      .order('payout_date', { ascending: false });
    payouts = data || [];
  }

  if (show_trophies) {
    const { data } = await supabase
      .from('trophies')
      .select('id, share_id, category, file_url, title, trophy_date, created_at, description')
      .eq('user_id', userId)
      .eq('is_public', true)
      .order('created_at', { ascending: false });
    trophies = data || [];
  }

  // Stats
  const totalPnl = trades.reduce((a, t) => a + (Number(t.pnl) || 0), 0);
  const totalPayout = payouts.reduce((a, p) => a + (Number(p.amount) || 0), 0);
  const period = prefs.calendar_mode === 'fixed'
    ? [fmtDate(dateFrom), fmtDate(dateTo)].filter(Boolean).join(' – ')
    : 'Last ' + (prefs.calendar_rolling_days || 30) + ' days';
  const hasTrading = show_trades || show_calendar;

  return (
    <StudioSurface kind="share">
      <main className="profile-wrap min-h-screen">
        <header className="profile-head">
          <Link href="/" aria-label="PropLogAI home"><Logo size={32} /></Link>
          <h1>Trader profile</h1>
        </header>
        <dl className="profile-stats">
          {hasTrading && <div className="profile-stat">
            <dt>Trading P&amp;L</dt><dd className={pnlResult(totalPnl).text}>{fmtMoney(totalPnl)}</dd>
            <small>{trades.length} trades · {period}</small>
          </div>}
          {show_payouts && <div className="profile-stat">
            <dt>Payouts received</dt><dd className={pnlResult(totalPayout).text}>{fmtMoney(totalPayout)}</dd>
            <small>{payouts.length} logged · All time</small>
          </div>}
          {show_trophies && <div className="profile-stat">
            <dt>Shared milestones</dt><dd>{trophies.length}</dd><small>Trophy Wall</small>
          </div>}
        </dl>
        {show_calendar && <section className="profile-block" aria-label="P&L calendar">
          <PnlCalendar trades={trades.map(({ trade_date, pnl }) => ({ trade_date, pnl }))} referenceDate={dateTo || trades[0]?.trade_date} />
        </section>}
        {show_trades && <section className="profile-block">
          <h2>Recent trades</h2>
          {trades.length ? <ProfileTradeList trades={trades} /> : <p className="profile-empty">No trades in this period.</p>}
        </section>}
        {show_payouts && <section className="profile-block">
          <h2>Payouts</h2>
          {payouts.length === 0 && <p className="profile-empty">No payouts shared yet.</p>}
          {payouts.map(p => <div className="profile-payout" key={p.id}>
            <div><strong>{p.firm_name}</strong><div className="text-sm text-white/55">{fmtDate(p.payout_date)}</div></div>
            <span className={'font-mono ' + pnlResult(p.amount).text}>{fmtMoney(p.amount)}</span>
          </div>)}
        </section>}
        {show_trophies && <section className="profile-block">
          <h2>Trophy Wall</h2>
          {trophies.length === 0 && <p className="profile-empty">No milestones shared yet.</p>}
          <div className="profile-certs">{trophies.map(t => {
            const content = <><img src={t.file_url} alt="" loading="lazy" /><strong>{t.title}</strong>
              <time>{categoryLabel(t.category)} · {milestoneDate(t)}</time>{t.description && <p>{t.description}</p>}</>;
            return t.share_id ? <Link key={t.id} href={'/trophy/' + encodeURIComponent(t.share_id)}>{content}</Link> : <div key={t.id}>{content}</div>;
          })}</div>
        </section>}
      </main>
    </StudioSurface>
  );
}
