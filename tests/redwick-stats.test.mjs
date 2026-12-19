import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { backtest, lastSixMonths, calendar2026, monthlyResults, monthlyEquity } from '../lib/redwick/product.mjs';
import { performance } from '../lib/redwick/performance.mjs';

const {trades,examples}=JSON.parse(await readFile('app/redwick/history.json','utf8'));
const r=performance(trades);

test('archived replay-source curve still matches V4.3.29 export totals',()=>{
  assert.equal(trades.length,194);
  assert.deepEqual(r.curve[0],['2025-01-01',0]);
  assert.equal(r.curve.length,195);
  assert.equal(r.curve[56][1],1435.02);
  assert.equal(r.curve.at(-1)[1],8045.66);
  assert.ok(trades.every(([date],i)=>date>='2025-01-01' && date<='2026-12-17' && (!i || date>=trades[i-1][0])));
});

test('the supplied rolling monthly results reconcile to the twelve-month report',()=>{
  assert.equal(monthlyResults.length,13);
  assert.deepEqual(monthlyResults.map(month=>month.net),[-292.35,451.25,0,400,115.65,483.63,1600,798.97,494.10,149.08,889.49,1456.40,30.75]);
  assert.equal(monthlyResults.reduce((sum,month)=>sum+month.trades,0),141);
  assert.equal(backtest.trades,141);
  assert.equal(backtest.netPips,6576.97);
  assert.equal(backtest.net,'+6,576.97');
  assert.deepEqual(monthlyEquity[0],['2025-12-18',0]);
  assert.deepEqual(monthlyEquity[1],['2025-12-31',-292.35]);
  assert.deepEqual(monthlyEquity.at(-1),['2026-12-17',6576.97]);
  assert.equal(monthlyEquity.length,14);
  assert.equal(monthlyEquity[2][1],monthlyEquity[3][1]);
});

test('calendar 2026 has a different total from the rolling report and no losing months',()=>{
  assert.equal(calendar2026.trades,138);
  assert.equal(calendar2026.net,'+6,869.32');
  assert.equal(calendar2026.losingMonths,0);
  assert.equal(calendar2026.months[1].trades,0);
  assert.equal(calendar2026.months.at(-1).date,'2026-12-17');
});

test('the two supplied performance windows retain the correct risk and accuracy metrics',()=>{
  for (const window of [lastSixMonths,backtest]) {
    assert.equal(window.wins+window.losses,window.trades);
    assert.equal(window.profitableDays+window.losingDays,window.tradingDays);
    assert.equal(window.averageProfit,46.65);
    assert.equal(window.eod,325.45);
    assert.equal(window.floating,159.25);
    assert.equal(window.worstDay,-233.95);
    assert.equal(window.lossStreak,4);
    assert.equal(window.losingDayStreak,2);
    assert.equal(window.winStreak,6);
  }
  assert.deepEqual([lastSixMonths.trades,lastSixMonths.tradingDays,lastSixMonths.netPips,lastSixMonths.winRate,lastSixMonths.dayAccuracy,lastSixMonths.profitFactor,lastSixMonths.intraday,lastSixMonths.winningDayStreak],
    [99,72,4618.79,'48.48%','63.89%','2.08',438.96,5]);
  assert.deepEqual([backtest.trades,backtest.tradingDays,backtest.netPips,backtest.winRate,backtest.dayAccuracy,backtest.profitFactor,backtest.intraday,backtest.winningDayStreak],
    [141,103,6576.97,'48.94%','65.05%','2.03',453.30,6]);
});

test('historical replay-source risk calculation resets at the year boundary',()=>{
  assert.equal(r.eod,325.45);
  assert.equal(r.intraday,438.96);
  assert.equal(r.floating,148.75);
  assert.equal(r.worstDay,200);
  assert.equal(r.winStreak,6);
  assert.equal(r.lossStreak,4);
  const oneDay=performance([['2025-12-31',-50000,50000,false],['2026-01-02',-8000,8000,false],['2026-01-02',9000,2500,true]]);
  assert.equal(oneDay.eod,0);
  assert.equal(oneDay.intraday,105);
});

test('both New York replays use corresponding exported 2026 fills and matching candles',()=>{
  assert.deepEqual(examples.map(t=>t.side),['Buy','Sell']);
  for (const t of examples) {
    assert.equal(t.session,'New York');
    assert.equal(t.candles.length,60);
    const day=new Date(t.date+' 00:00 UTC').toISOString().slice(0,10);
    assert.ok(trades.some(([date,pips,,buy])=>date===day && pips===t.pips*100 && buy===(t.side==='Buy')));
    assert.equal(Math.round((t.exit-t.entry)*(t.side==='Buy'?1000:-1000)),t.pips*100);
    for(const [index,price] of [[33,t.entry],[33+t.duration,t.exit]]) {
      const [,high,low]=t.candles[index];
      assert.ok(price>=low && price<=high);
    }
  }
});
