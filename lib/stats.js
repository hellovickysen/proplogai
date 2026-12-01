export function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function computeStats(trades) {
  const n = trades.length;
  const wins = trades.filter((t) => num(t.pnl) > 0);
  const losses = trades.filter((t) => num(t.pnl) < 0);
  const net = trades.reduce((a, t) => a + num(t.pnl), 0);
  const grossWin = wins.reduce((a, t) => a + num(t.pnl), 0);
  const grossLoss = Math.abs(losses.reduce((a, t) => a + num(t.pnl), 0));
  const winRate = n ? (wins.length / n) * 100 : 0;
  const profitFactor = grossLoss > 0 ? grossWin / grossLoss : null;
  return { n, net, winRate, profitFactor, wins: wins.length, losses: losses.length };
}

export function equitySeries(trades) {
  const sorted = [...trades].sort(
    (a, b) => new Date(a.trade_date || a.closed_at || a.created_at) - new Date(b.trade_date || b.closed_at || b.created_at)
  );
  let cum = 0;
  return sorted.map((t) => {
    cum += num(t.pnl);
    return cum;
  });
}

/**
 * Build chart data for the interactive equity curve.
 * Groups trades by day, computes daily P&L and running cumulative.
 * Returns [{ date, label, daily, cumulative }]
 */
export function equityChartData(trades) {
  const sorted = [...trades].sort(
    (a, b) => new Date(a.trade_date || a.closed_at || a.created_at) - new Date(b.trade_date || b.closed_at || b.created_at)
  );
  // Group by date
  const dayMap = {};
  sorted.forEach((t) => {
    const d = t.trade_date || (t.closed_at || t.created_at || '').slice(0, 10);
    if (!dayMap[d]) dayMap[d] = 0;
    dayMap[d] += num(t.pnl);
  });
  const days = Object.keys(dayMap).sort();
  let cum = 0;
  return days.map((d) => {
    cum += dayMap[d];
    const dt = new Date(d + 'T00:00:00Z');
    return {
      date: d,
      label: dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      daily: Math.round(dayMap[d] * 100) / 100,
      cumulative: Math.round(cum * 100) / 100,
    };
  });
}

// Match the signed performance figures in AI Analytics. The same palette is
// used by text, result badges and SVG charts throughout the journal.
export const pnlTones = {
  gain: { label: 'Win', sign: '+', color: '#34d399', text: 'text-emerald-400', surface: 'border-emerald-400/20 bg-emerald-500/10', edge: 'border-l-emerald-400/50' },
  loss: { label: 'Loss', sign: '-', color: '#fb7185', text: 'text-rose-400', surface: 'border-rose-400/20 bg-rose-500/10', edge: 'border-l-rose-400/50' },
  flat: { label: 'Break-even', sign: '', color: '#94a3b8', text: 'text-slate-400', surface: 'border-slate-400/20 bg-slate-400/10', edge: 'border-l-slate-400/40' },
};
const unrecorded = { ...pnlTones.flat, label: 'No result' };

export function pnlResult(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return unrecorded;
  const amount = Number(value);
  if (!Number.isFinite(amount)) return unrecorded;
  if (Math.abs(amount) < 0.005) return pnlTones.flat;
  return amount > 0 ? pnlTones.gain : pnlTones.loss;
}

export function fmtMoney(v) {
  const result = pnlResult(v);
  if (result === unrecorded) return '—';
  return result.sign + '$' + Math.abs(Number(v)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtCalendarPnl(v) {
  const result = pnlResult(v);
  if (result === unrecorded) return '—';
  if (result === pnlTones.flat) return '$0';
  const abs = Math.abs(Number(v));
  if (abs < 1) return fmtMoney(v);
  if (abs >= 1000) return result.sign + '$' + Number((abs / 1000).toFixed(1)) + 'K';
  return result.sign + '$' + Math.round(abs);
}

export function fmtMoneyCompact(v) {
  const result = pnlResult(v);
  if (result === unrecorded) return '—';
  const abs = Math.abs(Number(v));
  if (abs >= 1000000) return result.sign + '$' + (abs / 1000000).toFixed(1) + 'M';
  if (abs >= 10000) return result.sign + '$' + (abs / 1000).toFixed(1) + 'K';
  return fmtMoney(v);
}

/**
 * Get the current trading date as YYYY-MM-DD string.
 * Trading day boundary = midnight UTC = 5:30 AM IST.
 * A trade at 3:00 AM IST belongs to the previous trading day.
 * A trade at 6:00 AM IST belongs to the new trading day.
 */
export function getTradingDate() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Get the current trading month as YYYY-MM string.
 * Uses the same UTC boundary as getTradingDate.
 */
export function getTradingMonth() {
  return new Date().toISOString().slice(0, 7);
}

/* ─── Phase 6: Discipline stats ───────────────────────────────── */
