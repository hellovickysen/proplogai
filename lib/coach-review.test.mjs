import test from 'node:test';
import assert from 'node:assert/strict';
import { coachSessions, reportScore, reviewDate } from './coach-review.mjs';

test('Coach preserves zero and falls back only to recorded scoring dimensions', () => {
  assert.equal(reportScore({ mistakes: { overall_score: 0, scores: { discipline: 84 } } }), 0);
  assert.equal(reportScore({ mistakes: { scores: { discipline: '80', psychology: 0, consistency: ' ', score_version: 11 } } }), 40);
  assert.equal(reportScore({ mistakes: { overall_score: -1, scores: { discipline: null, execution: 'unscored' } } }), null);
  assert.equal(reportScore({ summary: 'Older saved review' }), null);
});

test('Coach dates follow the journal day including the IST midnight boundary', () => {
  assert.equal(reviewDate('2026-04-30T18:30:00Z'), '1 May 2026');
  assert.equal(reviewDate(null), '');
});

test('session results include break-even trades and exclude unrecorded P&L', () => {
  const trades = [
    { session: 'London', pnl: 12 }, { session: 'London', pnl: 0 }, { session: 'London', pnl: ' ' },
    { session: 'New York', pnl: '-20' }, { session: 'Asian', pnl: null }, { session: '', pnl: 90 },
  ];
  assert.deepEqual(coachSessions(trades), [
    { name: 'London', count: 2, net: 12, winRate: 50 },
    { name: 'New York', count: 1, net: -20, winRate: 0 },
  ]);
});
