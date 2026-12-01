'use client';

import { reviewDate } from '@/lib/coach-review.mjs';

export default function InsightsTab({ reports, onReview, onOverview, interactive }) {
  const latest = reports[0];
  if (!latest) return <section className="ws-panel coach-empty"><h2>Your growth plan</h2>
    <p>Your first review brings together the habits to practice and the ones to keep.</p>
    <button className="coach-link" disabled={!interactive} onClick={onOverview}>Go to overview →</button>
  </section>;

  const data = latest.mistakes || {};
  const focus = data.one_habit;
  const strength = data.best_habit;
  const actions = (Array.isArray(data.action_plan) ? data.action_plan : []).filter(item => typeof item === 'string' || item?.action);
  const patterns = Array.isArray(data.recurring_mistakes) ? data.recurring_mistakes : [];
  const emotions = Array.isArray(data.psychology?.insights) ? data.psychology.insights : [];
  const notes = data.psychology?.guardrails || [];
  const improvements = data.improvements || [];
  const hasPlan = focus?.habit || strength?.habit || actions.length || patterns.length || emotions.length || notes.length || improvements.length;
  return <section className="coach-stack">
    <div className="coach-section-head"><div><h2>Your growth plan</h2><p className="coach-muted">From your review on {reviewDate(latest.created_at)}</p></div>
      <button className="coach-link" disabled={!interactive} onClick={onReview}>Read the review →</button></div>
    {!hasPlan && <p className="ws-panel coach-muted">This saved review has no growth plan.</p>}
    {(focus?.habit || strength?.habit) && <div className="coach-pair">
      {focus?.habit && <article className="ws-panel coach-practice"><p className="coach-label">Practice next</p><h3>{focus.habit}</h3>
        {focus.reason && <p>{focus.reason}</p>}{focus.improvement && <p>{focus.improvement}</p>}
        {(focus.trade_count != null || (focus.evidence_strength ?? focus.confidence_pct) != null) && <div className="coach-source">
          {focus.trade_count != null && <span>{focus.trade_count} trades</span>}
          {(focus.evidence_strength ?? focus.confidence_pct) != null && <span>{focus.evidence_strength != null ? 'Evidence strength' : 'Reported confidence'} {focus.evidence_strength ?? focus.confidence_pct}%</span>}
        </div>}
      </article>}
      {strength?.habit && <article className="ws-panel coach-practice"><p className="coach-label">Keep doing</p><h3>{strength.habit}</h3>
        {strength.message && <p>{strength.message}</p>}
        <div className="coach-source">{strength.trade_count != null && <span>{strength.trade_count} trades</span>}
          {strength.win_rate != null && <span>{strength.win_rate}% win rate</span>}</div>
      </article>}
    </div>}
    {actions.length > 0 && <article className="ws-panel coach-plan"><h3>Action plan</h3>
      <ol>{actions.map((item, i) => <li key={i}><div>{typeof item === 'string' ? item : item.action}
        {(item.impact != null || item.difficulty != null || item.priority != null) && <div className="coach-source">
          {item.priority != null && <span>Priority {item.priority}</span>}{item.impact != null && <span>Impact {item.impact}/5</span>}
          {item.difficulty != null && <span>Difficulty {item.difficulty}/5</span>}</div>}</div></li>)}</ol>
    </article>}
    {(patterns.length > 0 || emotions.length > 0) && <div className="coach-pair">
      {patterns.length > 0 && <article className="ws-panel"><h3>Recurring mistakes</h3><dl className="coach-list">
        {patterns.map((item, i) => <div key={i}><dt>{item.pattern}</dt>{item.frequency && <dd>{item.frequency} frequency</dd>}</div>)}
      </dl></article>}
      {emotions.length > 0 && <article className="ws-panel"><h3>Emotion patterns</h3><dl className="coach-list">
        {emotions.map((item, i) => <div key={i}><dt>{item.emotion || item.label}</dt><dd>
          {(item.trade_count ?? item.count) != null && <span>{item.trade_count ?? item.count} trades</span>}
          {item.win_rate != null && <span>{item.win_rate}% win rate</span>}{item.observation && <p>{item.observation}</p>}
        </dd></div>)}
      </dl></article>}
    </div>}
    {(notes.length > 0 || improvements.length > 0) && <div className="coach-pair">
      {notes.length > 0 && <article className="ws-panel"><h3>Propol’s notes</h3><ul className="coach-bullets">
        {notes.map((item, i) => <li key={i}>{item}</li>)}</ul></article>}
      {improvements.length > 0 && <article className="ws-panel"><h3>Progress</h3><ul className="coach-bullets">
        {improvements.map((item, i) => <li key={i}>{item}</li>)}</ul></article>}
    </div>}
  </section>;
}
