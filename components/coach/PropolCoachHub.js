'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import WorkspaceParticles from '@/components/dashboard/WorkspaceParticles';
import QuickLogModal from '@/components/trades/QuickLogModal';
import { generateCoachReport } from '@/app/dashboard/coach/actions';
import { MIN_REVIEW_TRADES } from '@/lib/coach-review.mjs';
import CoachTabs from './CoachTabs';
import EmailReportButton from './EmailReportButton';
import OverviewTab from './OverviewTab';
import TradeAnalysisTab from './TradeAnalysisTab';
import MonthlyReviewTab from './MonthlyReviewTab';
import InsightsTab from './InsightsTab';
import './coach.css';

export default function PropolCoachHub({
  reports, analyses, tradeCount, persona, streaks, sessions, coachUsed, coachLimit, analysisUsed, analysisLimit,
  planAccess, canReview, children,
}) {
  const requestedTab = useSearchParams().get('tab');
  const tab = ['analysis', 'review', 'playbook'].includes(requestedTab) ? requestedTab : 'overview';
  const [expandedReport, setExpandedReport] = useState(null);
  const [showLog, setShowLog] = useState(false);
  const [interactive, setInteractive] = useState(false);
  useEffect(() => { setInteractive(true); }, []);
  const [generating, setGenerating] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const logTrigger = useRef(null);
  const router = useRouter();
  const limitReached = coachLimit != null && coachUsed >= coachLimit &&
    planAccess.effectivePlan === 'basic' && !planAccess.isBeta && !planAccess.isAdmin;
  const canGenerate = canReview && !limitReached && tradeCount >= MIN_REVIEW_TRADES;
  const busy = generating || refreshing;

  function changeTab(id, focus = false) {
    if (id !== tab) {
      const url = new URL(window.location.href);
      if (id === 'overview') url.searchParams.delete('tab');
      else url.searchParams.set('tab', id);
      window.history.pushState(null, '', url);
    }
    if (focus) document.getElementById('coach-tab-' + id)?.focus();
  }

  function openLog(event) {
    logTrigger.current = event.currentTarget;
    setShowLog(true);
  }

  function readLatest() {
    setExpandedReport('latest');
    changeTab('review', true);
  }

  async function generate() {
    if (!canGenerate || busy || inFlight.current) return;
    inFlight.current = true;
    setError('');
    setGenerating(true);
    try {
      const result = await generateCoachReport();
      if (!result?.ok) {
        const message = result?.error || '';
        setError(/rate limit|signed in|monthly|at least|elite plan/i.test(message) ? message : 'Propol couldn’t create this review. Try again.');
        return;
      }
      readLatest();
      startTransition(() => router.refresh());
    } catch {
      setError('Propol couldn’t confirm the save. Check your reviews before retrying.');
    } finally {
      setGenerating(false);
      inFlight.current = false;
    }
  }

  return <div className="ws-page coach-page">
    <header className="ws-hero coach-hero">
      <WorkspaceParticles />
      <div><p className="ws-account"><i aria-hidden="true" /> Across all accounts</p>
        <h1>Propol <span>AI Coach</span></h1>
        <p className="coach-intro">A review of your trading habits and one focus for your next session.</p>
      </div>
    </header>
    {children}
    <CoachTabs active={tab} onChange={changeTab} interactive={interactive} />
    {error && <p className="coach-error" role="alert">{error}</p>}
    <div id="coach-panel-overview" role="tabpanel" aria-labelledby="coach-tab-overview" hidden={tab !== 'overview'}>
      {tab === 'overview' && <OverviewTab reports={reports} persona={persona} streaks={streaks} sessions={sessions} tradeCount={tradeCount}
        interactive={interactive} onLog={openLog} onRead={readLatest} onGenerate={generate} canGenerate={canGenerate} generating={busy} limitReached={limitReached} />}
    </div>
    <div id="coach-panel-analysis" role="tabpanel" aria-labelledby="coach-tab-analysis" hidden={tab !== 'analysis'}>
      {tab === 'analysis' && <TradeAnalysisTab analyses={analyses} usedThisMonth={analysisUsed} limit={analysisLimit}
        planAccess={planAccess} tradeCount={tradeCount} interactive={interactive} onLog={openLog} />}
    </div>
    <div id="coach-panel-review" role="tabpanel" aria-labelledby="coach-tab-review" hidden={tab !== 'review'}>
      {tab === 'review' && reports.length > 0 && planAccess?.effectivePlan === 'elite' && <EmailReportButton />}
      {tab === 'review' && <MonthlyReviewTab reports={reports} usedThisMonth={coachUsed} limit={coachLimit}
        onGenerate={generate} generating={busy} canGenerate={canGenerate} limitReached={limitReached}
        tradeCount={tradeCount} interactive={interactive} onLog={openLog} expanded={expandedReport} onExpand={setExpandedReport} />}
    </div>
    <div id="coach-panel-playbook" role="tabpanel" aria-labelledby="coach-tab-playbook" hidden={tab !== 'playbook'}>
      {tab === 'playbook' && <InsightsTab reports={reports} interactive={interactive} onReview={readLatest} onOverview={() => changeTab('overview', true)} />}
    </div>
    {showLog && <QuickLogModal showFullForm={false} onClose={() => {
      setShowLog(false);
      if (logTrigger.current?.isConnected) logTrigger.current.focus({ preventScroll: true });
      else document.getElementById('coach-tab-' + tab)?.focus();
    }} />}
  </div>;
}
