'use client';

import { MIN_REVIEW_TRADES, reviewDate } from '@/lib/coach-review.mjs';

export default function HeroCard({ report, tradeCount, onLog, onGenerate, onRead, canGenerate, generating, limitReached, interactive }) {
  if (!report) {
    const remaining = Math.max(0, MIN_REVIEW_TRADES - tradeCount);
    return <section className="coach-focus" aria-labelledby="coach-first-title">
      <p className="coach-label">Your first review</p>
      <h2 id="coach-first-title">{remaining ? (tradeCount ? 'Keep building your journal.' : 'Start with your last trade.') : 'Your journal is ready for a review.'}</h2>
      <p className="coach-copy">{remaining
        ? 'Propol can review your journal once you’ve logged ' + MIN_REVIEW_TRADES + ' trades.'
        : 'Create a review to see the habits in your entries and a focus for your next session.'}</p>
      {remaining > 0 && <div className="coach-progress">
        <progress max={MIN_REVIEW_TRADES} value={tradeCount} aria-label="Trades toward your first review" />
        <span>{tradeCount} of {MIN_REVIEW_TRADES} trades logged</span>
      </div>}
      <div className="coach-actions">{remaining > 0
        ? <button className="ws-primary" disabled={!interactive} onClick={onLog}>{tradeCount ? 'Log a trade' : 'Log your first trade'} <span aria-hidden="true">↗</span></button>
        : canGenerate
          ? <button className="ws-primary" onClick={onGenerate} disabled={!interactive || generating}>{generating ? 'Creating review…' : 'Create my first review'}</button>
          : <p className="coach-muted">{limitReached ? 'Your monthly review allowance is used.' : 'Review generation is unavailable on this plan.'}</p>}
      </div>
    </section>;
  }

  const data = report.mistakes || {};
  const habit = data.one_habit;
  const focus = habit?.habit || data.today_focus;
  const headline = focus || data.headline || report.summary || 'Open your saved review';
  const reason = (habit?.habit && habit.reason) || data.key_insight || data.coach_summary;
  const date = reviewDate(report.created_at);
  const count = habit?.habit && habit.trade_count != null ? habit.trade_count : report.severity;
  return <section className="coach-focus" aria-labelledby="coach-focus-title">
    <p className="coach-label">{focus ? 'Next-session focus' : 'Latest review'}</p>
    <h2 id="coach-focus-title">{headline}</h2>
    {reason && reason !== headline && <p className="coach-copy">{reason}</p>}
    <div className="coach-source">
      {date && <time dateTime={report.created_at}>{date}</time>}
      {count > 0 && <span>{count} {Number(count) === 1 ? 'trade' : 'trades'} {habit?.habit && habit.trade_count != null ? 'behind this focus' : 'in this review'}</span>}
    </div>
    <button type="button" className="ws-primary" disabled={!interactive} onClick={onRead}>Read this review <span aria-hidden="true">→</span></button>
  </section>;
}
