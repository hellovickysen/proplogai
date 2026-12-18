import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { backtest } from '../lib/redwick/product.mjs';
import { performance } from '../lib/redwick/performance.mjs';

const {trades,examples}=JSON.parse(await readFile('app/redwick/history.json','utf8'));
const r=performance(trades);

test('NY curve spans both years and matches V4.3.29 export totals',()=>{
  assert.equal(trades.length,194);
  assert.deepEqual(r.curve[0],['2025-01-01',0]);
  assert.equal(r.curve.length,195);
  assert.equal(r.curve[56][1],1435.02);
  assert.equal(r.curve.at(-1)[1],8045.66);
  assert.ok(trades.every(([date],i)=>date>='2025-01-01' && date<='2026-12-17' && (!i || date>=trades[i-1][0])));
});

test('2026 monthly pips distinguish no trades in February and partial December',()=>{
  assert.deepEqual(r.months,[339.01,null,400,115.65,207.19,1829.31,766,352.39,236.08,889.49,1444.76,30.76]);
  assert.equal(r.net,6610.64);
  assert.equal(r.net.toFixed(2),backtest.net.replace(/[+,]/g,''));
  assert.equal(r.buy,2335.65);
  assert.equal(r.sell,4274.99);
  assert.equal(r.wins+r.losses,backtest.trades);
  assert.equal(r.wins,backtest.wins);
  assert.equal(r.losses,backtest.losses);
  assert.equal((100*r.wins/backtest.trades).toFixed(2)+'%',backtest.winRate);
  assert.equal(r.profitFactor,backtest.profitFactor);
});

test('2026 risk resets at the year boundary and counts each session close once',()=>{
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
