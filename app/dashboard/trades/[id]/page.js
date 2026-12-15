import StudioSurface from '@/components/layout/StudioSurface';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { fmtMoney, pnlResult } from '@/lib/stats';
import JournalInlineEdit from '@/components/trades/JournalInlineEdit';
import ConfidenceMeter from '@/components/trades/ConfidenceMeter';
import TradeShareMenu from '@/components/share/TradeShareMenu';
import DeleteTradeButton from '@/components/trades/DeleteTradeButton';
import FavoriteTradeButton from '@/components/trades/FavoriteTradeButton';
import ScreenshotGallery from '@/components/ui/ScreenshotGallery';
import { readAnalyticsAccountScope, canReviewAnalyticsTrade } from '@/lib/analytics-account-scope.mjs';

export const dynamic = 'force-dynamic';

const tradeDateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export default async function TradeDetailPage({ params, searchParams }) {
  const fromAnalytics = searchParams?.from === 'analytics';
  const isViewOnly = fromAnalytics || searchParams?.from === 'search';
  const { id } = params;
  const backHref = fromAnalytics ? '/dashboard/analytics' : '/dashboard/trades';
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Fetch trade with user_id check
  const { data: trade, error: tradeErr } = await supabase
    .from('trades')
    .select('id, user_id, account_id, pair, direction, entry_price, exit_price, stop_loss, lot_size, pnl, setup, setup_id, setup_ids, setup_follow_map, setup_followed, no_setup_reason, timeframe, session, trade_date, opened_at, closed_at, is_favorite, share_id, shared_until, created_at')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (tradeErr || !trade) {
    return (
      <StudioSurface kind="journal">
        <div className="p-6">
        <TradeBackLink href="/dashboard/trades" label="Back to Trades" />
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="text-4xl mb-4 opacity-30">🔍</div>
          <h2 className="text-lg font-semibold text-white/80 mb-2">Trade not found</h2>
          <p className="text-sm text-white/40">This trade doesn't exist or you don't have access to it.</p>
        </div>
      </div>
      </StudioSurface>
    );
  }

  // Direct and Analytics links use the same effective selection as the list/header.
  const accountScope = await readAnalyticsAccountScope(supabase, user);
  if (accountScope.error) return <StudioSurface kind="journal">
  <main className="p-6 text-white"><h1 className="text-xl font-semibold">Account selection unavailable</h1><p className="mt-2 text-sm text-white/60">{accountScope.error}</p></main>
</StudioSurface>;
  if (!canReviewAnalyticsTrade(trade, user.id, accountScope)) redirect(backHref);

  // Fetch journal entry
  const { data: journal } = await supabase
    .from('journal_entries')
    .select('id, trade_id, note, lesson, emotions, tags, confidence, screenshot_url, screenshot_urls, created_at')
    .eq('trade_id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  // Fetch user prefs for inline journal edit
  const { data: prefs } = await supabase
    .from('user_preferences')
    .select('custom_emotions, custom_tags, avatar_url, full_name')
    .eq('user_id', user.id)
    .maybeSingle();

  // Preserve the setup order so each badge can use its own follow status.
  const setupNames = trade.setup ? trade.setup.split(', ') : [];
  const setupFollowMap = trade.setup_follow_map && typeof trade.setup_follow_map === 'object' && !Array.isArray(trade.setup_follow_map)
    ? trade.setup_follow_map
    : {};
  const setupIds = Array.isArray(trade.setup_ids) ? trade.setup_ids : [];

  const pnl = trade.pnl;
  const tradeDate = trade.trade_date ? tradeDateFormat.format(new Date(trade.trade_date)) : null;
  const emotions = journal?.emotions || [];
  const tags = Array.isArray(journal?.tags) ? journal.tags : [];
  const screenshots = Array.isArray(journal?.screenshot_urls) ? journal.screenshot_urls.filter(Boolean) : [];
  if (!screenshots.length && journal?.screenshot_url) screenshots.push(journal.screenshot_url);

  return (
    <StudioSurface kind="journal">
      <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <div role="group" aria-label="Trade actions" className="mb-4 flex items-center justify-between gap-3">
        <TradeBackLink href={backHref} label={fromAnalytics ? "Back to AI Analytics" : "Back to Trades"} />
        {!fromAnalytics && <div className="flex items-center gap-2">
          <FavoriteTradeButton tradeId={trade.id} initialFavorite={trade.is_favorite} />
          <TradeShareMenu
            tradeId={trade.id}
            tradeData={{ pair: trade.pair, direction: trade.direction, pnl, trade_date: trade.trade_date, entry_price: trade.entry_price, exit_price: trade.exit_price, session: trade.session, setup: trade.setup, avatarUrl: prefs?.avatar_url || null, fullName: prefs?.full_name || '' }}
            initialShareId={trade.share_id}
            initialSharedUntil={trade.shared_until}
          />
          <DeleteTradeButton tradeId={id} pair={trade.pair} />
        </div>}
      </div>

      {/* Trade Header */}
      <div className="studio-trade-head rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 mb-4">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">{trade.pair}</h1>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold uppercase ${
                trade.direction === 'long'
                  ? 'bg-cyan-500/10 text-cyan-200 border border-cyan-400/30'
                  : 'bg-violet-500/10 text-violet-200 border border-violet-400/30'
              }`}>
                <svg width="14" height="10" viewBox="0 0 14 10" fill="none" className="shrink-0">
                  {trade.direction === 'long'
                    ? <path d="M1 9L4.5 4L7.5 6.5L13 1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    : <path d="M1 1L4.5 6L7.5 3.5L13 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  }
                </svg>
                {trade.direction}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/40">
              {tradeDate && <time dateTime={trade.trade_date}>{tradeDate}</time>}
              {trade.session && <span>· {trade.session}</span>}
              {trade.timeframe && <span>· {trade.timeframe}</span>}
            </div>
          </div>
          <div className="text-right">
            <div className={`text-3xl sm:text-4xl font-bold font-mono ${pnlResult(pnl).text}`}>
              {fmtMoney(pnl)}
            </div>
          </div>
        </div>

        {/* Setup badges — color reflects follow status */}
        {setupNames.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {setupNames.map((s, i) => {
              const followStatus = setupFollowMap[setupIds[i]] || trade.setup_followed;
              const isGoodSL = s === 'Good SL';
              const isBadOrNoSetup = s === 'Bad SL' || s === 'No Setup';
              let pillClass;
              if (followStatus === 'yes' || (!followStatus && isGoodSL)) {
                pillClass = 'bg-emerald-400/[0.1] border border-emerald-400/20 text-emerald-400';
              } else if (followStatus === 'no' || (!followStatus && isBadOrNoSetup)) {
                pillClass = 'bg-red-400/[0.1] border border-red-400/20 text-red-400';
              } else if (followStatus === 'partial') {
                pillClass = 'bg-amber-400/[0.1] border border-amber-400/20 text-amber-400';
              } else {
                pillClass = 'bg-slate-400/[0.08] border border-slate-400/20 text-slate-300';
              }
              return (
                <span key={i} className={`px-3 py-1 rounded-lg text-xs font-medium ${pillClass}`}>
                  ⚡ {s}
                </span>
              );
            })}
          </div>
        )}

        {/* Trade Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Entry" value={trade.entry_price != null ? Number(trade.entry_price).toFixed(5).replace(/0+$/, '').replace(/\.$/, '') : '—'} />
          <StatCard label="Exit" value={trade.exit_price != null ? Number(trade.exit_price).toFixed(5).replace(/0+$/, '').replace(/\.$/, '') : '—'} />
          <StatCard label="Stop Loss" value={trade.stop_loss != null ? Number(trade.stop_loss).toFixed(5).replace(/0+$/, '').replace(/\.$/, '') : '—'} />
          <StatCard label="Lot Size" value={trade.lot_size != null ? trade.lot_size : '—'} />
        </div>
      </div>

      {/* Journal — inline edit (from trades list) or view-only (from search) */}
      {isViewOnly ? (
        <>
          {journal ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 mb-4">
              <h2 className="font-mono text-xs uppercase tracking-wider text-white/55 mb-4">📝 Journal Entry</h2>
              {(emotions.length > 0 || tags.length > 0) && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {emotions.map((e, i) => (
                    <span key={`e-${i}`} className="px-2.5 py-1 rounded-lg bg-violet-400/[0.12] border border-violet-400/20 text-violet-300 text-xs font-medium">{e}</span>
                  ))}
                  {tags.map((t, i) => (
                    <span key={`t-${i}`} className="px-2.5 py-1 rounded-lg bg-cyan-400/[0.1] border border-cyan-400/20 text-cyan-300 text-xs font-medium">#{t}</span>
                  ))}
                </div>
              )}
              <ConfidenceMeter value={journal.confidence} />
              {journal.note && (
                <div className="mb-4">
                  <h3 className="text-xs font-semibold text-white/50 mb-2">Notes</h3>
                  <p className="text-sm text-white/70 leading-relaxed whitespace-pre-wrap">{journal.note}</p>
                </div>
              )}
              {journal.lesson && (
                <div className="mb-4">
                  <h3 className="text-xs font-semibold text-white/50 mb-2">Lesson Learned</h3>
                  <div className="rounded-xl bg-amber-400/[0.06] border border-amber-400/15 px-4 py-3">
                    <p className="text-sm text-amber-200/80 leading-relaxed whitespace-pre-wrap">{journal.lesson}</p>
                  </div>
                </div>
              )}
              {screenshots.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-white/50 mb-2">Screenshots</h3>
                  <ScreenshotGallery urls={screenshots} layout="grid" />
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 mb-4 text-center">
              <div className="text-2xl mb-2 opacity-30">📝</div>
              <p className="text-sm text-white/40">No journal entry for this trade</p>
            </div>
          )}
        </>
      ) : (
        <>
          <JournalInlineEdit tradeId={trade.id} journal={journal} userId={user.id} prefs={prefs} screenshots={screenshots} editTradeHref={`/dashboard/trades/${trade.id}/edit`} />
        </>
      )}

      {fromAnalytics && <div className="mt-6">
        <Link href={backHref} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/10 bg-white/[0.03] text-sm text-white/60 hover:text-white/80 hover:bg-white/[0.06] transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>
          Back to AI Analytics
        </Link>
      </div>}
    </div>
    </StudioSurface>
  );
}

function TradeBackLink({ href, label }) {
  return (
    <Link href={href} className="studio-trade-action" aria-label={label} title={label}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m12 19-7-7 7-7M5 12h14" />
      </svg>
    </Link>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2.5">
      <div className="font-mono text-[10px] uppercase tracking-wider text-white/40 mb-1">{label}</div>
      <div className="text-sm font-medium text-white/80 font-mono">{value}</div>
    </div>
  );
}
