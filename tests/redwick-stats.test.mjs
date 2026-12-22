import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { lastSixMonths, lastTwelveMonths, calendar2026, monthlyResults, monthlyEquity, equityTradeCount } from '../lib/redwick/product.mjs';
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

test('the combined 2026 month-by-month results reconcile with the report',()=>{
  assert.equal(monthlyResults.length,12);
  assert.deepEqual(monthlyResults.map(month=>month.net),[632.57,360.71,1387.86,639.59,1384.63,2929.12,1528.05,756.53,327.17,1166.38,2479.99,349.48]);
  assert.equal(monthlyResults.reduce((sum,month)=>sum+month.trades,0),403);
  assert.equal(calendar2026.trades,403);
  assert.equal(calendar2026.net,'+13,942.08');
  assert.equal(calendar2026.losingMonths,0);
  assert.equal(calendar2026.months[1].trades,18);
  assert.deepEqual(monthlyEquity[0],['2025-01-01',0]);
  assert.deepEqual(monthlyEquity[12],['2025-12-31',2352.91]);
  assert.deepEqual(monthlyEquity[13],['2026-01-31',2985.48]);
  assert.deepEqual(monthlyEquity.at(-1),['2026-12-18',16294.99]);
  assert.equal(monthlyEquity.length,25);
  assert.equal(equityTradeCount,755);
  assert.ok(monthlyEquity[5][1]<monthlyEquity[4][1]);
  assert.ok(monthlyEquity[11][1]<monthlyEquity[10][1]);
});

test('all three combined report windows preserve accuracy, breakevens and drawdown',()=>{
  const windows=[calendar2026,lastSixMonths,lastTwelveMonths];
  for (const r of windows) {
    assert.equal(r.wins+r.losses+r.breakevenTrades,r.trades);
    assert.equal(r.profitableDays+r.losingDays+r.breakevenDays,r.tradingDays);
    assert.equal(r.floating,177.60);
    assert.equal(r.worstDay,-266.40);
    assert.equal(r.lossStreak,5);
    assert.equal(r.losingDayStreak,5);
    assert.equal(r.winStreak,6);
    assert.equal(r.winningDayStreak,6);
  }
  assert.deepEqual(windows.map(r=>[r.trades,r.tradingDays,r.netPips,r.winRate,r.dayAccuracy,r.profitFactor,r.eod,r.intraday,r.closedTradeDD,r.unrealizedPeakDD]),
    [[403,234,13942.08,'44.17%','53.85%','2.13',345.92,395.82,352.30,511.72],
      [243,126,8329.09,'44.44%','55.56%','2.13',319.42,390.61,352.30,463.50],
      [412,241,14033.68,'43.93%','53.53%','2.11',345.92,395.82,352.30,511.72]]);
  assert.deepEqual(windows.map(r=>[r.grossProfit,r.grossLoss,r.averageProfit]),[
    [26264.03,-12321.95,34.60],[15674.37,-7345.28,34.28],[26709.98,-12676.30,34.06]]);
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
