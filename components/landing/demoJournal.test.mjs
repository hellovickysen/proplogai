import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import test from 'node:test';
import { demoJournal, demoExpenses, demoPayouts, demoRuleSessions, demoTrades, demoTrophies } from './demoJournal.mjs';

test('the fictional records agree with the numbers baked into the public walkthrough images', () => {
  assert.equal(demoTrades.length, 59);
  assert.equal(demoTrades[0].trade_date, '2027-01-01');
  assert.equal(demoJournal.period, 'Jan 2027');
  assert.equal(demoJournal.netTrading, 1170);
  assert.equal(demoJournal.followUps, 21);
  assert.equal(demoJournal.checked, 13);
  assert.deepEqual([demoJournal.postLoss, demoJournal.ruleAdherence, demoJournal.setupAdherence, demoJournal.sizeAdherence], [62, 81, 78, 85]);
  assert.deepEqual([demoJournal.fees, demoJournal.payouts, demoJournal.firmNet], [480, 430, -50]);
  assert.equal(demoTrophies.length, 4);
  for (const row of [...demoExpenses, ...demoPayouts, ...demoTrophies]) {
    assert.match(row.firm, /^Demo Firm [AB]$/);
  }
});

test('the daily discipline chart reconciles each session with the monthly rule checks', () => {
  assert.deepEqual(demoRuleSessions.map(day => day.date), [...new Set(demoTrades.map(trade => trade.trade_date))].sort());
  for (const day of demoRuleSessions) {
    const trades = demoTrades.filter(trade => trade.trade_date === day.date);
    const checks = trades.flatMap(trade => [trade.keptSetup, trade.keptSize]);
    assert.equal(day.checks, checks.length);
    assert.equal(day.met, checks.filter(Boolean).length);
    assert.equal(day.rate, Math.round(100 * day.met / day.checks));
  }
  const met = demoRuleSessions.reduce((total, day) => total + day.met, 0);
  assert.equal(Math.round(100 * met / (2 * demoJournal.trades)), demoJournal.ruleAdherence);
});

test('the public landing asset directory contains only the six designated demo images', async () => {
  const root = new URL('../../public/landing/', import.meta.url);
  assert.deepEqual(await readdir(root), ['demo']);
  const directory = new URL('demo/', root);
  // A private capture renamed to one of these public paths must also fail.
  const fictionalScreens = {
    'analytics.webp': 'b75bd95981bbf75f6555bcd5ff844f1be19ffcb72d5cba0fa28fc2128cacf353',
    'calendar.webp': 'a5846c8a5cdfa6fb4e96cb31d4fd36546c62bfa9481964a7dfd144a9dadc5129',
    'coach.webp': 'a3176e8547239ac3c90c41eae8d5e99a635ac07e680e0aad47f20b1cb0e8714a',
    'equity.webp': '5747c2a9ec0a6d2f9667f8388cbaf12d52c15bca3072da6c12d6e428c666158c',
    'expenses.webp': 'c8ff1e686917401f11316d2f12e72ad3700ab6400c5210013242fa21d9f982c7',
    'trophies.webp': 'de55277141f0616f91691a8ab1d842f606deae24a9f7eb830f146cdf1caf497f',
  };
  assert.deepEqual((await readdir(directory)).sort(), Object.keys(fictionalScreens));
  for (const [name, digest] of Object.entries(fictionalScreens)) {
    const bytes = await readFile(new URL(name, directory));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, name);
  }
});
