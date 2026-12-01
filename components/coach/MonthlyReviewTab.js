'use client';

import { MIN_REVIEW_TRADES, reportScore, reviewDate, scoreValue } from '@/lib/coach-review.mjs';
import { UpgradeModal } from '@/components/ui/BlurGate';
import { useState } from 'react';

function ReviewSection({ title, score, children }) {
  return <details className="coach-disclosure"><summary>{title}
    {scoreValue(score) !== null && <span className="coach-meta">{scoreValue(score)} / 100</span>}
  </summary><div className="coach-body">{children}</div></details>;
}

function ReviewCard({ report, expanded, onToggle, interactive }) {
  const data = report.mistakes || {};
  const score = reportScore(report);
  const discipline = data.rulebook_discipline || data.playbook_discipline || {};
  const psychology = data.psychology || {};
  const scores = data.scores || {};
  const mistakes = Array.isArray(data.recurring_mistakes) ? data.recurring_mistakes : [];
  const actions = Array.isArray(data.action_plan) ? data.action_plan : [];
  const improvements = Array.isArray(data.improvements) ? data.improvements : [];
  const title = data.headline || report.summary || 'Saved review';
  const sectionId = 'coach-review-' + report.id;
  return <article className="ws-panel coach-record">
    <button className="coach-record-trigger" disabled={!interactive} aria-expanded={expanded} aria-controls={sectionId} onClick={onToggle}>
      <span className="coach-record-caption"><span className="coach-meta">{reviewDate(report.created_at)}
        {report.severity > 0 && ' · ' + report.severity + (Number(report.severity) === 1 ? ' trade' : ' trades')}</span>
        <strong>{title}</strong>
      </span>
      {score !== null && <span className="coach-record-score">{score}<small> / 100</small></span>}
      <span className="coach-chevron" aria-hidden="true">{expanded ? '−' : '+'}</span>
    </button>
    <div id={sectionId} hidden={!expanded}>{expanded && <div className="coach-record-detail">
      {data.coach_summary && <p className="coach-review-summary">{data.coach_summary}</p>}
      {data.key_insight && data.key_insight !== title && <p>{data.key_insight}</p>}
      {data.today_focus && <p className="coach-focus-line"><strong>Next-session focus</strong>{data.today_focus}</p>}
      {(discipline.summary || discipline.setup_adherence_pct != null || discipline.no_setup_count != null || discipline.worst_pattern || discipline.recommendation) &&
        <ReviewSection title="Discipline" score={scores.discipline}>
          {discipline.summary && <p>{discipline.summary}</p>}
          {discipline.setup_adherence_pct != null && <p>Setup adherence · {discipline.setup_adherence_pct}%</p>}
          {discipline.no_setup_count != null && <p>Trades without a setup · {discipline.no_setup_count}</p>}
          {discipline.worst_pattern && <p>{discipline.worst_pattern}</p>}
          {discipline.recommendation && <p>{discipline.recommendation}</p>}
        </ReviewSection>}
      {(psychology.summary || psychology.insights?.length > 0) && <ReviewSection title="Psychology" score={scores.psychology}>
        {psychology.summary && <p>{psychology.summary}</p>}
        {psychology.insights?.length > 0 && <ul>{psychology.insights.map((item, i) => <li key={i}>
          {item.emotion || item.label}{item.win_rate != null ? ' · ' + item.win_rate + '% win rate' : item.stat ? ' · ' + item.stat : ''}
          {item.trade_count != null && ' · ' + item.trade_count + ' trades'}
        </li>)}</ul>}
      </ReviewSection>}
      {mistakes.length > 0 && <ReviewSection title="Execution" score={scores.execution}>
        <ul>{mistakes.map((item, i) => <li key={i}><strong>{item.pattern}</strong>
          {item.severity && ' · ' + item.severity + ' severity'}{item.frequency && ' · ' + item.frequency + ' frequency'}
          {item.fix && <p>{item.fix}</p>}</li>)}</ul>
      </ReviewSection>}
      {actions.length > 0 && <ReviewSection title="Action plan">
        <ol>{actions.map((item, i) => <li key={i}>{typeof item === 'string' ? item : item.action}</li>)}</ol>
      </ReviewSection>}
      {improvements.length > 0 && <ReviewSection title="Progress"><ul>{improvements.map((item, i) => <li key={i}>{item}</li>)}</ul></ReviewSection>}
      {!Object.keys(data).length && <p>{report.summary || 'This saved review contains no additional notes.'}</p>}
    </div>}</div>
  </article>;
}

export default function MonthlyReviewTab({ reports, usedThisMonth, limit, onGenerate, generating, canGenerate, limitReached,
  tradeCount, onLog, expanded, onExpand, interactive }) {
  const [showUpgrade, setShowUpgrade] = useState(false);
  const needed = Math.max(0, MIN_REVIEW_TRADES - tradeCount);
  return <section className="coach-stack">
    <div className="coach-section-head">
      <div><h2>Saved reviews</h2><p className="coach-muted">{usedThisMonth} {usedThisMonth === 1 ? 'review' : 'reviews'} this month{limit != null && ' · Plan allowance ' + limit}</p></div>
      {canGenerate && <button className="ws-primary" disabled={!interactive || generating} onClick={onGenerate}>{generating ? 'Creating review…' : 'Create a review'}</button>}
    </div>
    {limitReached && <div className="ws-panel coach-limit"><p>You’ve used this month’s review allowance.</p>
      <button className="coach-link" disabled={!interactive} onClick={() => setShowUpgrade(true)}>See upgrade options →</button></div>}
    {showUpgrade && <UpgradeModal onClose={() => setShowUpgrade(false)} feature="coach_report" />}
    {needed > 0 && <div className="ws-panel coach-empty"><h3>{reports.length ? 'Your next review' : 'Your first review'}</h3>
      <p>Log {needed} more {needed === 1 ? 'trade' : 'trades'} for Propol to review your journal.</p>
      <button className="coach-link" disabled={!interactive} onClick={onLog}>Log a trade →</button></div>}
    {!reports.length && !needed && !limitReached && <p className="ws-panel coach-muted">Your saved reviews will appear here after you create the first one.</p>}
    {reports.map((report, index) => {
      const isOpen = expanded === 'latest' ? index === 0 : expanded === report.id;
      return <ReviewCard key={report.id} report={report} interactive={interactive} expanded={isOpen} onToggle={() => onExpand(isOpen ? null : report.id)} />;
    })}
  </section>;
}
