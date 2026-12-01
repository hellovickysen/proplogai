'use client';

import { useState } from 'react';
import { UpgradeModal } from '@/components/ui/BlurGate';
import { reviewDate, scoreValue } from '@/lib/coach-review.mjs';

function AnalysisCard({ analysis }) {
  const data = analysis.mistakes || {};
  const score = scoreValue(data.trade_score ?? data.execution_score);
  const strengths = Array.isArray(data.good) ? data.good : Array.isArray(data.went_well) ? data.went_well : [];
  const warnings = Array.isArray(data.warnings) ? data.warnings : [];
  const mistakes = Array.isArray(data) ? data : Array.isArray(data.mistakes) ? data.mistakes : [];
  const coaching = Object.entries(data.coaching || {}).filter(([, comment]) => typeof comment === 'string' && comment);
  const lesson = data.lesson || data.fix;
  const title = analysis.summary || data.summary || 'Saved trade analysis';
  const hasDetails = strengths.length || warnings.length || mistakes.length || coaching.length || lesson;
  const header = <>
    <span className="coach-record-caption"><span className="coach-meta">{reviewDate(analysis.created_at)}</span><strong>{title}</strong></span>
    {(data.grade || score !== null) && <span className="coach-record-score">{data.grade}{data.grade && score !== null && ' · '}{score !== null && <>{score}<small> / 100</small></>}</span>}
  </>;
  if (!hasDetails) return <article className="ws-panel coach-record"><div className="coach-record-trigger">{header}</div></article>;
  return <details className="ws-panel coach-record coach-analysis"><summary className="coach-record-trigger">{header}</summary>
    <div className="coach-record-detail">
      {strengths.length > 0 && <section><h3>What went well</h3><ul>{strengths.map((item, i) => <li key={i}>{item}</li>)}</ul></section>}
      {warnings.length > 0 && <section><h3>Watch next time</h3><ul>{warnings.map((item, i) => <li key={i}>{item}</li>)}</ul></section>}
      {mistakes.length > 0 && <section><h3>Recorded mistakes</h3><ul>{mistakes.map((item, i) => <li key={i}>
        {typeof item === 'string' ? item : <><strong>{item.title || item.pattern}</strong> {item.detail || item.fix}</>}
      </li>)}</ul></section>}
      {coaching.length > 0 && <dl className="coach-commentary">{coaching.map(([label, comment]) => <div key={label}><dt>{label}</dt><dd>{comment}</dd></div>)}</dl>}
      {lesson && <p className="coach-focus-line"><strong>Takeaway</strong>{lesson}</p>}
    </div>
  </details>;
}

export default function TradeAnalysisTab({ analyses, usedThisMonth, limit, planAccess, tradeCount, onLog, interactive }) {
  const [showUpgrade, setShowUpgrade] = useState(false);
  const capped = limit != null && usedThisMonth >= limit && planAccess.effectivePlan === 'basic' && !planAccess.isAdmin && !planAccess.isBeta;
  return <section className="coach-stack">
    <div className="coach-section-head"><div><h2>Trade analysis</h2>
      <p className="coach-muted">{usedThisMonth} {usedThisMonth === 1 ? 'analysis' : 'analyses'} this month{limit != null && ' · Plan allowance ' + limit}</p>
    </div>{capped && <button className="coach-link" disabled={!interactive} onClick={() => setShowUpgrade(true)}>See upgrade options →</button>}</div>
    {showUpgrade && <UpgradeModal onClose={() => setShowUpgrade(false)} feature="ai_analysis" />}
    {analyses.length ? analyses.map(item => <AnalysisCard key={item.id} analysis={item} />) :
      <div className="ws-panel coach-empty"><h3>Feedback on a single trade</h3>
        <p>Choose Analyze on a saved trade to see Propol’s feedback here.</p>
        {!tradeCount && <button className="coach-link" disabled={!interactive} onClick={onLog}>Log your first trade →</button>}
      </div>}
  </section>;
}
