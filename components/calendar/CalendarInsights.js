'use client';

import { useState, useMemo } from 'react';
import { num, fmtMoney, pnlResult, pnlTones } from '@/lib/stats';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const metricCard = 'relative min-w-0 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5 min-[480px]:max-sm:min-h-24 min-[480px]:max-sm:p-3 sm:p-5';
const metricValue = 'mt-1 break-words font-display text-lg/6 font-bold min-[480px]:max-sm:text-xl/7 sm:mt-2 sm:text-2xl';

/* ─── Tooltip ──────────────────────────────────────────────── */

function Tooltip({ text }) {
  const [show, setShow] = useState(false);
  return (
    <span className="ml-1 inline-block shrink-0 sm:relative">
      <button
        type="button"
        onPointerEnter={(event) => { if (event.pointerType === 'mouse') setShow(true); }}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') setShow(false); }}
        onClick={() => setShow((s) => !s)}
        className="grid h-4 w-4 place-items-center rounded-full border border-white/15 text-[11px] text-white/30 hover:text-white/50"
        aria-label="Info"
        aria-expanded={show}
      >
        i
      </button>
      {show && (
        <span className="absolute inset-x-0 bottom-full z-20 mb-2 rounded-lg border border-white/10 bg-[#12121a] px-3 py-2 text-xs leading-relaxed text-white/60 shadow-xl sm:inset-x-auto sm:left-1/2 sm:w-52 sm:-translate-x-1/2">
          {text}
        </span>
      )}
    </span>
  );
}

/* ─── Win Rate Gauge (SVG semi-circle) ────────────────────── */

function TradeWinGauge({ wins, losses, breakeven, total, winPct }) {
  const R = 60;
  const STROKE = 10;
  const cx = 75;
  const cy = 75;
  // Semi-circle: 180 degrees from left to right (π radians)
  const halfCirc = Math.PI * R;

  const winFrac = total > 0 ? wins / total : 0;
  const beFrac = total > 0 ? breakeven / total : 0;
  const lossFrac = total > 0 ? losses / total : 0;

  // Arc lengths
  const winLen = winFrac * halfCirc;
  const beLen = beFrac * halfCirc;
  const lossLen = lossFrac * halfCirc;

  // Each arc: dasharray = segment + gap, dashoffset to position
  // Draw order: wins (green) from left, then breakeven (grey), then losses (red)
  const winOffset = 0;
  const beOffset = -(winLen);
  const lossOffset = -(winLen + beLen);

  return (
    <div className="flex flex-col items-center">
      <div className="relative shrink-0">
        <svg width="150" height="85" viewBox="0 0 150 85">
          {/* Background arc (dark) */}
          <path
            d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={STROKE}
            strokeLinecap="round"
          />
          {/* Loss arc (red) — drawn first (bottom layer) */}
          {losses > 0 && (
            <path
              d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
              fill="none"
              stroke={pnlTones.loss.color}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${halfCirc} ${halfCirc}`}
              strokeDashoffset={lossOffset}
              style={{ transition: 'stroke-dashoffset 0.6s ease' }}
            />
          )}
          {/* Breakeven arc (grey) */}
          {breakeven > 0 && (
            <path
              d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
              fill="none"
              stroke="rgba(255,255,255,0.25)"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${winLen + beLen} ${halfCirc}`}
              strokeDashoffset={0}
              style={{ transition: 'stroke-dasharray 0.6s ease' }}
            />
          )}
          {/* Win arc (green) — on top */}
          {wins > 0 && (
            <path
              d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
              fill="none"
              stroke={pnlTones.gain.color}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={`${winLen} ${halfCirc}`}
              strokeDashoffset={0}
              style={{ transition: 'stroke-dasharray 0.6s ease' }}
            />
          )}
        </svg>
        {/* Percentage in center */}
        <div className="absolute inset-0 flex items-end justify-center pb-1">
          <span className="font-display text-2xl font-bold text-white">{winPct}%</span>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          { label: 'Wins', count: wins, tone: pnlTones.gain },
          { label: 'Break-even', count: breakeven, tone: pnlTones.flat },
          { label: 'Losses', count: losses, tone: pnlTones.loss },
        ].map(({ label, count, tone }) => (
          <div key={label} className="flex flex-col items-center gap-1.5">
            <dt className="order-2 whitespace-nowrap text-[10px] text-slate-400">{label}</dt>
            <dd className={'grid h-9 min-w-9 place-items-center rounded-full border px-1 font-mono text-sm font-bold ' + tone.surface + ' ' + tone.text}>{count}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ─── Formatting helpers ───────────────────────────────────── */

function fmtCompact(v) {
  const n = num(v);
  const abs = Math.abs(n);
  const sign = pnlResult(n).sign;
  if (abs >= 1000) return sign + '$' + (abs / 1000).toFixed(1) + 'K';
  return sign + '$' + abs.toFixed(2);
}

/* ─── Compute insights ─────────────────────────────────────── */

function computeInsights(trades, mode) {
  if (!trades || trades.length === 0) return null;
  const isAllTime = mode === 'all';

  const byDay = {};
  const bySession = {};
  const byPair = {};
  let longs = 0, shorts = 0, wins = 0, losses = 0, breakeven = 0;
  let grossWin = 0, grossLoss = 0;
  const tradeDates = new Set();
  const dailyPnl = {}; // date → total pnl (for day streak)

  for (const t of trades) {
    const pnl = num(t.pnl);
    const raw = t.trade_date || t.closed_at || t.created_at;

    // Day of week
    if (raw) {
      const d = new Date(raw);
      const dow = d.getUTCDay();
      if (!byDay[dow]) byDay[dow] = { count: 0, pnl: 0 };
      byDay[dow].count += 1;
      byDay[dow].pnl += pnl;
      const dateKey = raw.slice(0, 10);
      tradeDates.add(dateKey);
      dailyPnl[dateKey] = (dailyPnl[dateKey] || 0) + pnl;
    }

    // Session
    if (t.session) {
      if (!bySession[t.session]) bySession[t.session] = { count: 0, pnl: 0 };
      bySession[t.session].count += 1;
      bySession[t.session].pnl += pnl;
    }

    // Pair
    if (t.pair) {
      if (!byPair[t.pair]) byPair[t.pair] = { count: 0, pnl: 0 };
      byPair[t.pair].count += 1;
      byPair[t.pair].pnl += pnl;
    }

    // Direction
    if (t.direction === 'long') longs++;
    else if (t.direction === 'short') shorts++;

    // Win/loss/breakeven
    if (pnl > 0) { wins++; grossWin += pnl; }
    else if (pnl < 0) { losses++; grossLoss += Math.abs(pnl); }
    else breakeven++;
  }

  const total = trades.length;

  // Day-based metrics: sort by appropriate value
  const dayEntries = Object.entries(byDay);

  // For all-time: use average (pnl / count of that day of week)
  const dayValue = (entry) => isAllTime ? entry[1].pnl / entry[1].count : entry[1].pnl;
  const dayCount = (entry) => isAllTime ? (entry[1].count) : entry[1].count;

  const mostActive = dayEntries.length > 0
    ? [...dayEntries].sort((a, b) => b[1].count - a[1].count)[0]
    : null;

  const mostProfitable = dayEntries.length > 0
    ? [...dayEntries].sort((a, b) => dayValue(b) - dayValue(a))[0]
    : null;

  const leastProfitable = dayEntries.length > 0
    ? [...dayEntries].sort((a, b) => dayValue(a) - dayValue(b))[0]
    : null;

  // Session/pair: same average logic for all-time
  const sessionEntries = Object.entries(bySession);
  const sessionValue = (e) => isAllTime ? e[1].pnl / e[1].count : e[1].pnl;
  const bestSession = sessionEntries.length > 0
    ? [...sessionEntries].sort((a, b) => sessionValue(b) - sessionValue(a))[0]
    : null;

  const pairEntries = Object.entries(byPair);
  const pairValue = (e) => isAllTime ? e[1].pnl / e[1].count : e[1].pnl;
  const bestPair = pairEntries.length > 0
    ? [...pairEntries].sort((a, b) => pairValue(b) - pairValue(a))[0]
    : null;

  // Day streak — consecutive winning/losing days
  const sortedDates = Object.keys(dailyPnl).sort();
  let currentStreak = 0;
  let streakType = null; // 'win' or 'loss'
  let maxWinStreak = 0, maxLossStreak = 0;
  let curWin = 0, curLoss = 0;

  for (const date of sortedDates) {
    if (dailyPnl[date] > 0) {
      curWin++;
      curLoss = 0;
      if (curWin > maxWinStreak) maxWinStreak = curWin;
    } else if (dailyPnl[date] < 0) {
      curLoss++;
      curWin = 0;
      if (curLoss > maxLossStreak) maxLossStreak = curLoss;
    } else {
      curWin = 0;
      curLoss = 0;
    }
  }
  // Current streak (from the end)
  if (sortedDates.length > 0) {
    const lastPnl = dailyPnl[sortedDates[sortedDates.length - 1]];
    if (lastPnl > 0) {
      streakType = 'win';
      currentStreak = 0;
      for (let i = sortedDates.length - 1; i >= 0; i--) {
        if (dailyPnl[sortedDates[i]] > 0) currentStreak++;
        else break;
      }
    } else if (lastPnl < 0) {
      streakType = 'loss';
      currentStreak = 0;
      for (let i = sortedDates.length - 1; i >= 0; i--) {
        if (dailyPnl[sortedDates[i]] < 0) currentStreak++;
        else break;
      }
    }
  }

  // Performance metrics
  const profitFactor = grossLoss > 0 ? (grossWin / grossLoss) : grossWin > 0 ? Infinity : 0;
  const expectancy = total > 0 ? (grossWin - grossLoss) / total : 0;
  const avgWin = wins > 0 ? grossWin / wins : 0;
  const avgLoss = losses > 0 ? grossLoss / losses : 0;
  const winPct = total > 0 ? Math.round((wins / total) * 100) : 0;

  return {
    // Win Rate gauge
    wins, losses, breakeven, total, winPct,
    // Day patterns
    mostActive: mostActive ? {
      day: DAYS[mostActive[0]],
      shortDay: SHORT_DAYS[mostActive[0]],
      count: mostActive[1].count,
      avgCount: isAllTime ? (mostActive[1].count / Math.max(1, Math.ceil(tradeDates.size / 7))).toFixed(1) : null,
    } : null,
    mostProfitable: mostProfitable ? {
      day: DAYS[mostProfitable[0]],
      shortDay: SHORT_DAYS[mostProfitable[0]],
      pnl: dayValue(mostProfitable),
    } : null,
    leastProfitable: leastProfitable ? {
      day: DAYS[leastProfitable[0]],
      shortDay: SHORT_DAYS[leastProfitable[0]],
      pnl: dayValue(leastProfitable),
    } : null,
    // Direction
    direction: longs + shorts > 0 ? (longs >= shorts ? 'Long' : 'Short') : null,
    directionPct: longs + shorts > 0 ? Math.round((Math.max(longs, shorts) / (longs + shorts)) * 100) : 0,
    // Session/pair
    bestSession: bestSession ? { name: bestSession[0], pnl: sessionValue(bestSession) } : null,
    bestPair: bestPair ? { name: bestPair[0], pnl: pairValue(bestPair) } : null,
    // Performance
    profitFactor: profitFactor === Infinity ? '∞' : profitFactor.toFixed(2),
    expectancy,
    avgWin,
    avgLoss,
    // Streak
    currentStreak,
    streakType,
    maxWinStreak,
    maxLossStreak,
    // Meta
    tradingDays: tradeDates.size,
    isAllTime,
  };
}

/* ─── Main Component ───────────────────────────────────────── */

export default function CalendarInsights({ monthTrades, allTrades }) {
  const [view, setView] = useState('month');
  const trades = view === 'month' ? monthTrades : allTrades;
  const data = useMemo(() => computeInsights(trades, view), [trades, view]);
  if (!data) return null;

  const avgLabel = data.isAllTime ? 'avg' : '';

  const cards = [
    {
      label: 'Most Active',
      tooltip: 'The day of the week you traded most often',
      value: data.mostActive?.day || '—',
      sub: data.mostActive
        ? data.isAllTime ? `${data.mostActive.avgCount} avg trades` : `${data.mostActive.count} trades`
        : null,
    },
    {
      label: 'Most Profitable',
      tooltip: data.isAllTime ? 'Day with highest average P&L per occurrence' : 'Day with highest total P&L this month',
      value: data.mostProfitable?.day || '—',
      sub: data.mostProfitable ? fmtMoney(data.mostProfitable.pnl) : null,
      subColor: data.mostProfitable ? pnlResult(data.mostProfitable.pnl).text : null,
      subSuffix: data.isAllTime && data.mostProfitable ? ` avg per ${data.mostProfitable.shortDay}` : null,
    },
    {
      label: 'Least Profitable',
      tooltip: data.isAllTime ? 'Day with lowest average P&L per occurrence' : 'Day with lowest total P&L this month',
      value: data.leastProfitable?.day || '—',
      sub: data.leastProfitable ? fmtMoney(data.leastProfitable.pnl) : null,
      subColor: data.leastProfitable ? pnlResult(data.leastProfitable.pnl).text : null,
      subSuffix: data.isAllTime && data.leastProfitable ? ` avg per ${data.leastProfitable.shortDay}` : null,
    },
    {
      label: 'Trade Direction',
      tooltip: 'Whether you take more long or short positions',
      value: data.direction || '—',
      sub: data.direction ? `${data.directionPct}% of trades` : null,
    },
    {
      label: 'Best Session',
      tooltip: data.isAllTime ? 'Session with highest average P&L' : 'Session with highest P&L this month',
      value: data.bestSession?.name || '—',
      sub: data.bestSession ? fmtMoney(data.bestSession.pnl) : null,
      subColor: data.bestSession ? pnlResult(data.bestSession.pnl).text : null,
      subSuffix: data.isAllTime ? ' avg' : null,
    },
    {
      label: 'Best Pair',
      tooltip: data.isAllTime ? 'Pair with highest average P&L' : 'Pair with highest P&L this month',
      value: data.bestPair?.name || '—',
      sub: data.bestPair ? fmtMoney(data.bestPair.pnl) : null,
      subColor: data.bestPair ? pnlResult(data.bestPair.pnl).text : null,
      subSuffix: data.isAllTime ? ' avg' : null,
    },
  ];

  const bottomCards = [
    {
      label: 'Profit Factor',
      tooltip: 'Gross profits divided by gross losses. Above 1.0 means profitable overall.',
      value: data.profitFactor,
      valueColor: Number(data.profitFactor) >= 1 ? 'text-emerald-400' : Number(data.profitFactor) > 0 ? 'text-rose-400' : 'text-white',
    },
    {
      label: 'Trade Expectancy',
      tooltip: 'Average expected profit/loss per trade. Positive means your system is profitable.',
      value: fmtCompact(data.expectancy),
      valueColor: pnlResult(data.expectancy).text,
      sub: 'per trade',
    },
    {
      label: 'Avg Win / Loss',
      tooltip: 'Average winning trade amount vs average losing trade amount.',
      customRender: true,
    },
    {
      label: 'Day Streaks',
      tooltip: 'Longest runs of winning and losing trading days in this view. A break-even trading day resets the streak.',
      customRender: true,
    },
  ];

  return (
    <div>
      {/* Toggle */}
      <div className="mb-3 flex items-center justify-end gap-1">
        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-white/35">View</span>
        {[{ key: 'month', label: 'Month' }, { key: 'all', label: 'All-Time' }].map((s) => (
          <button
            key={s.key}
            onClick={() => setView(s.key)}
            className={'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ' + (view === s.key ? 'bg-white/[0.08] text-white' : 'text-white/35 hover:text-white/60')}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Win rate and trading patterns */}
      <div className="grid grid-cols-2 gap-2 min-[480px]:max-sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
        {/* Win Rate gauge — spans 2 rows on desktop */}
        <div className="relative col-span-2 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] p-5 min-[480px]:max-sm:col-span-3 sm:col-span-1 sm:row-span-2">
          <div className="flex w-full items-center">
            <span className="font-mono text-xs uppercase tracking-wider text-white/55">Win Rate</span>
            <Tooltip text="Win rate breakdown: wins, breakeven (P&L = 0), and losses" />
          </div>
          <div className="mt-3">
            <TradeWinGauge
              wins={data.wins}
              losses={data.losses}
              breakeven={data.breakeven}
              total={data.total}
              winPct={data.winPct}
            />
          </div>
        </div>

        {cards.map((card) => (
          <div key={card.label} className={metricCard}>
            <div className="flex items-center">
              <span className="font-mono text-[10px]/tight uppercase tracking-wider text-white/55 sm:text-xs">{card.label}</span>
              <Tooltip text={card.tooltip} />
            </div>
            <div className={metricValue + ' ' + (card.valueColor || 'text-white')}>
              {card.value}
            </div>
            {card.sub && (
              <div className={`mt-0.5 break-words font-mono text-xs/4 sm:mt-1 sm:text-sm ${card.subColor || 'text-white/45'}`}>
                {card.sub}{card.subSuffix && <span className="text-white/30">{card.subSuffix}</span>}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Performance metrics */}
      <div className="mt-2 grid grid-cols-2 gap-2 min-[480px]:max-sm:grid-cols-3 sm:mt-3 sm:gap-3 xl:grid-cols-4">
        {bottomCards.map((card) => (
          <div key={card.label} className={metricCard + (card.label === 'Day Streaks' ? ' col-span-2 min-[480px]:max-sm:col-span-3 sm:col-span-1' : '')}>
            <div className="flex items-center">
              <span className="font-mono text-[10px]/tight uppercase tracking-wider text-white/55 sm:text-xs">{card.label}</span>
              <Tooltip text={card.tooltip} />
            </div>

            {card.label === 'Avg Win / Loss' ? (
              <div className="mt-1 space-y-0.5 sm:mt-2 sm:space-y-1">
                <div className={'break-words font-display text-base font-bold min-[480px]:max-sm:text-lg/6 sm:text-lg ' + pnlResult(data.avgWin).text}>{fmtCompact(data.avgWin)}</div>
                <div className={'break-words font-display text-base font-bold min-[480px]:max-sm:text-lg/6 sm:text-lg ' + pnlResult(-data.avgLoss).text}>{fmtCompact(-data.avgLoss)}</div>
              </div>
            ) : card.label === 'Day Streaks' ? (
              <>
                <dl className="mt-2 grid grid-cols-2 divide-x divide-white/10">
                  {[
                    { label: 'Longest win streak', days: data.maxWinStreak, color: 'text-emerald-400' },
                    { label: 'Longest loss streak', days: data.maxLossStreak, color: 'text-rose-400' },
                  ].map(({ label, days, color }) => (
                    <div key={label} className="min-w-0 pr-2 last:pl-3 last:pr-0">
                      <dt className="text-[11px] font-medium leading-tight text-slate-300">{label}</dt>
                      <dd className={'mt-1 font-display text-xl font-bold leading-tight ' + color}>
                        {days} {days === 1 ? 'day' : 'days'}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1 border-t border-white/10 pt-2 text-xs/4 text-white/55">
                  <span>Current streak</span>
                  <strong className="font-medium text-slate-200">
                    {data.currentStreak > 0
                      ? data.currentStreak + (data.streakType === 'win' ? ' winning ' : ' losing ') + (data.currentStreak === 1 ? 'day' : 'days')
                      : 'None'}
                  </strong>
                </p>
              </>
            ) : (
              <>
                <div className={metricValue + ' ' + (card.valueColor || 'text-white')}>
                  {card.value}
                </div>
                {card.sub && (
                  <div className="mt-0.5 break-words font-mono text-xs/4 sm:mt-1 sm:text-sm text-white/45">{card.sub}</div>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
