import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { backtest } from '../lib/redwick/product.mjs';

test('GoldPulse page and email statistics agree with the saved simulated equity curve',async()=>{
  const {curve}=JSON.parse(await readFile('app/redwick/history.json','utf8'));
  const pips=curve.slice(1).map((n,i)=>n-curve[i]);
  const wins=pips.filter(p=>p>0), losses=pips.filter(p=>p<0);
  assert.equal(pips.length,backtest.trades);
  assert.equal(wins.length,backtest.wins);
  assert.equal(losses.length,backtest.losses);
  assert.equal((100*wins.length/pips.length).toFixed(2)+'%',backtest.winRate);
  assert.equal((curve.at(-1)-curve[0]).toFixed(2),backtest.net.replace(/[+,]/g,''));
  const sum=values=>values.reduce((a,b)=>a+b,0);
  assert.equal((-sum(wins)/sum(losses)).toFixed(2),backtest.profitFactor);
  const drawdown=Math.max(...curve.map((v,i)=>Math.max(...curve.slice(0,i+1))-v));
  assert.equal(drawdown.toFixed(2),backtest.drawdown);
});
