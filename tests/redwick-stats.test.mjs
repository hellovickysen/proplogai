import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { lastSixMonths, lastTwelveMonths, calendar2026, monthlyResults, monthlyEquity } from '../lib/redwick/product.mjs';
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

test('the 2026 monthly results and equity curve reconcile to the calendar year',()=>{
  assert.equal(monthlyResults.length,12);
  assert.deepEqual(monthlyResults.map(month=>month.net),[451.25,0,400,115.65,483.63,1600,798.97,494.10,149.08,889.49,1456.40,30.75]);
  assert.equal(monthlyResults.reduce((sum,month)=>sum+month.trades,0),138);
  assert.equal(calendar2026.trades,138);
  assert.equal(calendar2026.net,'+6,869.32');
  assert.equal(calendar2026.losingMonths,0);
  assert.equal(calendar2026.months[1].trades,0);
  assert.deepEqual(monthlyEquity[0],['2026-01-01',0]);
  assert.deepEqual(monthlyEquity[1],['2026-01-31',451.25]);
  assert.deepEqual(monthlyEquity.at(-1),['2026-12-17',6869.32]);
  assert.equal(monthlyEquity.length,13);
  assert.equal(monthlyEquity[1][1],monthlyEquity[2][1]);
  assert.ok(monthlyEquity.every(([date])=>date.startsWith('2026-')));
});

test('last-six-month detailed metrics stay scoped to the supplied report',()=>{
  const r=lastSixMonths;
  assert.equal(r.wins+r.losses,r.trades);
  assert.equal(r.profitableDays+r.losingDays,r.tradingDays);
  assert.equal(r.averageProfit,46.65);
  assert.equal(r.eod,325.45);
  assert.equal(r.floating,159.25);
  assert.equal(r.worstDay,-233.95);
  assert.equal(r.lossStreak,4);
  assert.equal(r.losingDayStreak,2);
  assert.equal(r.winStreak,6);
  assert.deepEqual([r.trades,r.tradingDays,r.netPips,r.winRate,r.dayAccuracy,r.profitFactor,r.intraday,r.winningDayStreak],
    [99,72,4618.79,'48.48%','63.89%','2.08',438.96,5]);
});

test('rolling twelve-month detail preserves the supplied report, independently of the calendar year',()=>{
  const r=lastTwelveMonths;
  assert.equal(r.wins+r.losses,r.trades);
  assert.equal(r.profitableDays+r.losingDays,r.tradingDays);
  assert.deepEqual([r.trades,r.tradingDays,r.wins,r.losses,r.profitableDays,r.losingDays,r.netPips,r.winRate,r.dayAccuracy,r.profitFactor],
    [141,103,69,72,67,36,6576.97,'48.94%','65.05%','2.03']);
  assert.deepEqual([r.grossProfit,r.grossLoss,r.averageProfit,r.eod,r.intraday,r.floating,r.worstDay,r.lossStreak,r.losingDayStreak,r.winStreak,r.winningDayStreak],
    [12941.66,-6364.69,46.65,325.45,453.30,159.25,-233.95,4,2,6,6]);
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
