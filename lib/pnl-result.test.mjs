import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtCalendarPnl, fmtMoney, fmtMoneyCompact, pnlResult } from './stats.js';

test('gains and losses have the Analytics colors and a matching sign', () => {
  assert.equal(pnlResult('12.45').text, 'text-emerald-400');
  assert.equal(pnlResult(-12.45).text, 'text-rose-400');
  assert.equal(pnlResult('-12.45').label, 'Loss');
  assert.equal(fmtMoney('12.45'), '+$12.45');
  assert.equal(fmtMoney(-12.45), '-$12.45');
  assert.equal(fmtMoneyCompact(-25000), '-$25.0K');
});

test('break-even has an unsigned zero amount and a neutral result', () => {
  for (const value of [0, -0, '0.00', 0.1 + 0.2 - 0.3]) {
    assert.equal(pnlResult(value).label, 'Break-even');
    assert.equal(pnlResult(value).text, 'text-slate-400');
    assert.equal(fmtMoney(value), '$0.00');
    assert.equal(fmtMoneyCompact(value), '$0.00');
  }
});

test('unrecorded and invalid amounts produce a dash and no win or loss', () => {
  for (const value of [null, undefined, '', '  ', 'invalid', false, NaN, Infinity]) {
    assert.equal(pnlResult(value).label, 'No result');
    assert.equal(fmtMoney(value), '—');
    assert.equal(fmtMoneyCompact(value), '—');
  }
});

test('compact calendar labels keep the direction of sub-dollar results visible', () => {
  assert.equal(fmtCalendarPnl(0.23), '+$0.23');
  assert.equal(fmtCalendarPnl(-0.11), '-$0.11');
  assert.equal(fmtCalendarPnl(-0.001), '$0');
  assert.equal(fmtCalendarPnl(-1250), '-$1.3K');
  assert.equal(fmtCalendarPnl(null), '—');
});
