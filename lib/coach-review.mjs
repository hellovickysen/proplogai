import { computeStats, pnlResult } from './stats.js';

export const MIN_REVIEW_TRADES = 5;

export const reviewDimensions = {
  discipline: 'Discipline',
  execution: 'Execution',
  psychology: 'Psychology',
  risk_management: 'Risk management',
  consistency: 'Consistency',
};

export function scoreValue(value) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

export function reportScore(report) {
  const data = report?.mistakes;
  const overall = scoreValue(data?.overall_score);
  if (overall !== null) return overall;
  const values = Object.keys(reviewDimensions).map(key => scoreValue(data?.scores?.[key])).filter(value => value !== null);
  return values.length ? Math.round(values.reduce((total, value) => total + value, 0) / values.length) : null;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });

export function reviewDate(timestamp) {
  const time = Date.parse(timestamp);
  return Number.isFinite(time) ? dateFormat.format(time) : '';
}

export function coachSessions(trades) {
  const grouped = new Map();
  for (const trade of trades) {
    const name = trade.session?.trim();
    if (!name || pnlResult(trade.pnl).label === 'No result') continue;
    if (!grouped.has(name)) grouped.set(name, []);
    grouped.get(name).push(trade);
  }
  return Array.from(grouped, ([name, items]) => {
    const { n, net, winRate } = computeStats(items);
    return { name, count: n, net, winRate: Math.round(winRate) };
  }).sort((a, b) => b.net - a.net || a.name.localeCompare(b.name));
}
