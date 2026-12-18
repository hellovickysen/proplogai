import Link from 'next/link';
import { fmtMoneyCompact, pnlResult } from '@/lib/stats';

function fmtDate(d) {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch (e) {
    return '—';
  }
}

function FavoriteTradeNumber({ tradeNum }) {
  return <span className="relative flex h-6 w-8 items-center justify-center overflow-hidden rounded-md border border-cyan-400/60 bg-[#12121a] font-mono text-[10px] text-white" title="Saved trade" aria-label="Saved trade"><span className="absolute inset-y-0 left-0 w-3 bg-cyan-400 [clip-path:polygon(0_0,100%_0,65%_50%,100%_100%,0_100%)]" /><span className="relative ml-1">{tradeNum}</span></span>;
}

export default function TradeTable({ rows, showFilters = false, compact = false, totalCount = 0 }) {
  if (!rows || rows.length === 0) {
    return <div className="py-6 text-center text-sm text-white/40">No trades to show yet.</div>;
  }
  return (
    <>
      {/* Cards fit tablets where the full table would need horizontal scrolling. */}
      <div className={compact ? "space-y-2 sm:hidden" : "space-y-2 lg:hidden"}>
        {rows.map((t, idx) => {
          const result = pnlResult(t.pnl);
          const hasNote = t._journal && t._journal.hasNote;
          const hasImages = t._journal && t._journal.hasImages;
          const hasJournal = hasNote || hasImages;
          const leftBorderColor = result.edge;
          const setup = t.setup?.split(', ')[0];
          const tradeNum = t._tradeNum || (totalCount > 0 ? totalCount - idx : rows.length - idx);
          return (
            <Link
              key={t.id}
              href={'/dashboard/trades/' + t.id}
              data-trade-id={t.id}
              className={'block rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 border-l-[3px] ' + leftBorderColor}
            >
              {/* Row 1: Pair + P&L */}
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-semibold">{t.pair}</span>
                  <span className={'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ' + (t.direction === 'long' ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300' : 'border-red-400/25 bg-red-500/10 text-red-300')}>
                    <svg width="10" height="7" viewBox="0 0 14 10" fill="none" className="shrink-0">{t.direction === 'long' ? <path d="M1 9L4.5 4L7.5 6.5L13 1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M1 1L4.5 6L7.5 3.5L13 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}</svg>
                    {t.direction === 'long' ? 'Long' : 'Short'}
                  </span>
                  {hasJournal && (
                    <span className="text-xs text-amber-400/60">📝</span>
                  )}
                </div>
                <span className={'font-mono text-base font-bold ' + result.text}>
                  {fmtMoneyCompact(t.pnl)}
                </span>
              </div>
              {/* Row 2: Meta info */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-white/40">
                  {t.is_favorite ? <FavoriteTradeNumber tradeNum={tradeNum} /> : <span className="rounded border border-transparent px-1 py-px text-white/25">#{tradeNum}</span>}
                  <span className="whitespace-nowrap">{fmtDate(t.trade_date || t.closed_at || t.created_at)}</span>
                  {t.session && <><span className="text-white/20">·</span><span className="whitespace-nowrap">{t.session}</span></>}
                  {setup && (
                    <span className={'max-w-full rounded-lg border px-2 py-0.5 font-sans [overflow-wrap:anywhere] ' +
                      (setup === 'No Setup' ? 'border-red-400/20 bg-red-500/10 text-red-300' : 'border-cyan-400/20 bg-cyan-500/10 text-cyan-300')}>
                      {setup}
                    </span>
                  )}
                </div>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-white/40"><path d="m9 18 6-6-6-6" /></svg>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Full table */}
      <div className={compact ? "hidden overflow-x-auto sm:block" : "hidden overflow-x-auto lg:block"}>
      <table className="ws-trade-table w-full min-w-[900px] border-collapse text-sm">
        <caption className="sr-only">Trade history</caption>
        <thead>
          <tr className="text-left font-mono text-xs uppercase tracking-wider text-white/55">
            <th scope="col" className="px-2 pb-3 w-10">#</th>
            <th scope="col" className="px-3 pb-3">Pair</th>
            <th scope="col" className="px-3 pb-3">Dir</th>
            <th scope="col" className="px-3 pb-3">Date</th>
            <th scope="col" className="px-3 pb-3">Session</th>
            <th scope="col" className="px-3 pb-3">Result</th>
            <th scope="col" className="px-3 pb-3 text-right">P&amp;L</th>
            <th scope="col" className="px-3 pb-3">Entry</th>
            <th scope="col" className="px-3 pb-3">Exit</th>
            {!compact && <th scope="col" className="px-3 pb-3">Setup</th>}
            {!compact && <th scope="col" className="px-3 pb-3">Tags</th>}
            {!compact && <th scope="col" className="px-3 pb-3">Emotions</th>}
            <th scope="col" className="px-3 pb-3">Conf</th>
            <th scope="col" className="px-3 pb-3"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t, idx) => {
            const result = pnlResult(t.pnl);
            const emotions = (t._journal && t._journal.emotions) || [];
            const hasNote = t._journal && t._journal.hasNote;
            const hasImages = t._journal && t._journal.hasImages;
            const hasJournal = hasNote || hasImages;
            const confidence = t._journal && t._journal.confidence != null ? t._journal.confidence : null;
            const zebra = idx % 2 === 1 ? 'bg-white/[0.02]' : '';
            const leftBorder = 'border-l-[3px] ' + result.edge;

            const setupNames = t.setup ? t.setup.split(', ').filter(Boolean) : [];
            const tradeNum = t._tradeNum || (totalCount > 0 ? totalCount - idx : rows.length - idx);

            return (
              <tr
                key={t.id}
                data-trade-id={t.id}
                className={
                  'border-t border-white/5 transition-colors hover:bg-white/[0.04] ' +
                  zebra + ' ' + leftBorder
                }
              >
                {/* Trade number */}
                <td className="px-2 py-3.5">
                  {t.is_favorite ? <FavoriteTradeNumber tradeNum={tradeNum} /> : <span className="flex h-6 w-6 items-center justify-center rounded-md border border-transparent bg-white/[0.06] font-mono text-[10px] text-white/30">{tradeNum}</span>}
                </td>

                {/* Pair + journal icon */}
                <td className="px-3 py-3.5 font-display font-semibold">
                  <Link href={'/dashboard/trades/' + t.id} className="hover:text-cyan-400">
                    {t.pair}
                    {hasJournal && (
                      <span className="ml-1.5 text-xs text-amber-400/70 align-middle" title="Has journal entry">&#128221;</span>
                    )}
                  </Link>
                </td>

                {/* Direction */}
                <td className="px-3 py-3.5">
                  <span className={'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ' + (t.direction === 'long' ? 'border-blue-400/30 bg-blue-500/15 text-blue-300' : 'border-red-400/30 bg-red-500/15 text-red-300')}>
                    <svg width="14" height="10" viewBox="0 0 14 10" fill="none" className="shrink-0">{t.direction === 'long' ? <path d="M1 9L4.5 4L7.5 6.5L13 1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M1 1L4.5 6L7.5 3.5L13 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}</svg>
                    {t.direction === 'long' ? 'Long' : 'Short'}
                  </span>
                </td>

                {/* Date — just the date */}
                <td className="px-3 py-3.5 font-mono text-white/60">
                  {fmtDate(t.trade_date || t.closed_at || t.created_at)}
                </td>

                {/* Session — separate column */}
                <td className="px-3 py-3.5 font-mono text-xs text-white/50">
                  {t.session || '—'}
                </td>

                {/* Result */}
                <td className="px-3 py-3.5">
                  <span className={'rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ' + result.surface + ' ' + result.text}>
                    {result.label.toUpperCase()}
                  </span>
                </td>

                {/* P&L */}
                <td className={'px-3 py-3.5 text-right font-mono text-base font-bold ' + result.text}>{fmtMoneyCompact(t.pnl)}</td>

                {/* Entry */}
                <td className="px-3 py-3.5 font-mono text-white/60">{t.entry_price != null ? t.entry_price : '—'}</td>

                {/* Exit */}
                <td className="px-3 py-3.5 font-mono text-white/60">{t.exit_price != null ? t.exit_price : '—'}</td>

                {/* Setup — hidden in compact mode */}
                {!compact && (
                <td className="px-3 py-3.5">
                  {setupNames.length > 0 ? (
                    <div className="flex items-center gap-1">
                      <span className={'rounded-full border px-2 py-0.5 text-xs ' + (setupNames[0] === 'No Setup' ? 'border-red-400/20 bg-red-500/10 text-red-300' : 'border-cyan-400/20 bg-cyan-500/10 text-cyan-300')}>{setupNames[0]}</span>
                      {setupNames.length > 1 && (
                        <span className="group relative cursor-default">
                          <span className="rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-xs text-white/50">+{setupNames.length - 1}</span>
                          <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#12121a] px-3 py-2 text-xs text-white/80 shadow-lg group-hover:block">
                            {setupNames.slice(1).join(', ')}
                          </span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-white/40">—</span>
                  )}
                </td>
                )}

                {/* Tags — hidden in compact mode */}
                {!compact && (() => {
                  const tags = (t._journal && t._journal.tags) || [];
                  return (
                    <td className="px-3 py-3.5">
                      {tags.length > 0 ? (
                        <div className="flex items-center gap-1">
                          <span className="rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2 py-0.5 text-xs text-cyan-200">{tags[0]}</span>
                          {tags.length > 1 && (
                            <span className="group relative cursor-default">
                              <span className="rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-xs text-white/50">+{tags.length - 1}</span>
                              <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#12121a] px-3 py-2 text-xs text-white/80 shadow-lg group-hover:block">
                                {tags.slice(1).join(', ')}
                              </span>
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-white/40">—</span>
                      )}
                    </td>
                  );
                })()}

                {/* Emotions — hidden in compact mode */}
                {!compact && (
                <td className="px-3 py-3.5">
                  {emotions.length > 0 ? (
                    <div className="flex items-center gap-1">
                      <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-2 py-0.5 text-xs text-violet-200">{emotions[0]}</span>
                      {emotions.length > 1 && (
                        <span className="group relative cursor-default">
                          <span className="rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-xs text-white/50">+{emotions.length - 1}</span>
                          <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#12121a] px-3 py-2 text-xs text-white/80 shadow-lg group-hover:block">
                            {emotions.slice(1).join(', ')}
                          </span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-white/40">—</span>
                  )}
                </td>
                )}

                {/* Confidence */}
                <td className="px-3 py-3.5 font-mono text-xs text-white/60">
                  {confidence != null ? (
                    <span className={'rounded-full px-2 py-0.5 ' + (confidence >= 4 ? 'bg-emerald-500/15 text-emerald-300' : confidence >= 2 ? 'bg-amber-500/15 text-amber-300' : 'bg-red-500/15 text-red-300')}>{confidence}/5</span>
                  ) : (
                    <span className="text-white/40">—</span>
                  )}
                </td>

                {/* Details link */}
                <td className="px-3 py-3.5 text-right">
                  <Link
                    href={'/dashboard/trades/' + t.id}
                    aria-label={'View trade details for ' + t.pair + ', trade ' + tradeNum}
                    title="View trade details"
                    className="inline-grid h-9 w-9 place-items-center rounded-lg text-cyan-300 hover:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400/70"
                  >
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </>
  );
}
