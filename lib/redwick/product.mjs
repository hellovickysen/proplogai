export const name = 'RedWick GoldPulse V1';
export const disclaimer = 'Past results do not guarantee future results.';

const twoDecimals = value => Math.round(value * 100) / 100;
export const formatPips = value => value.toLocaleString('en-US', {
  minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero'
});

// Gold Pulse v1 combined TradingView backtest. Values are expressed in pips.
export const monthlyResults = [
  {date:'2026-01-31', label:'Jan', trades:29, net:632.57},
  {date:'2026-02-28', label:'Feb', trades:18, net:360.71},
  {date:'2026-03-31', label:'Mar', trades:23, net:1387.86},
  {date:'2026-04-30', label:'Apr', trades:34, net:639.59},
  {date:'2026-05-31', label:'May', trades:36, net:1384.63},
  {date:'2026-06-30', label:'Jun', trades:35, net:2929.12},
  {date:'2026-07-31', label:'Jul', trades:54, net:1528.05},
  {date:'2026-08-31', label:'Aug', trades:26, net:756.53},
  {date:'2026-09-30', label:'Sep', trades:39, net:327.17},
  {date:'2026-10-31', label:'Oct', trades:38, net:1166.38},
  {date:'2026-11-30', label:'Nov', trades:42, net:2479.99},
  {date:'2026-12-18', label:'Dec*', trades:29, net:349.48}
];

// 2025 entry-month totals from the same combined TradingView export as 2026.
const monthlyResults2025 = [
  {date:'2025-01-31',trades:34,net:132.14},
  {date:'2025-02-28',trades:28,net:489.14},
  {date:'2025-03-31',trades:31,net:208.71},
  {date:'2025-04-30',trades:28,net:809.47},
  {date:'2025-05-31',trades:27,net:-81.90},
  {date:'2025-06-30',trades:31,net:400.36},
  {date:'2025-07-31',trades:33,net:-336.50},
  {date:'2025-08-31',trades:31,net:-112.71},
  {date:'2025-09-30',trades:28,net:105.15},
  {date:'2025-10-31',trades:28,net:978.40},
  {date:'2025-11-30',trades:26,net:-278.69},
  {date:'2025-12-31',trades:27,net:39.34}
];

const equityMonths = [...monthlyResults2025, ...monthlyResults];
export const equityTradeCount = equityMonths.reduce((sum,month)=>sum+month.trades,0);
let total=0;
export const monthlyEquity = [['2025-01-01',0], ...equityMonths.map(({date,net}) => {
  total += Math.round(net*100);
  return [date,total/100];
})];

function summary(data) {
  const netPips=twoDecimals(data.grossProfit+data.grossLoss);
  return {
    ...data, netPips, net:formatPips(netPips),
    winRate:(100*data.wins/data.trades).toFixed(2)+'%',
    dayAccuracy:(100*data.profitableDays/data.tradingDays).toFixed(2)+'%',
    profitFactor:(data.grossProfit/Math.abs(data.grossLoss)).toFixed(2),
    averageProfit:twoDecimals(netPips/data.trades)
  };
}

export const calendar2026 = {
  ...summary({
    trades:403, tradingDays:234, wins:178, losses:209, breakevenTrades:16,
    profitableDays:126, losingDays:105, breakevenDays:3,
    grossProfit:26264.03, grossLoss:-12321.95, eod:345.92, intraday:395.82,
    closedTradeDD:352.30, unrealizedPeakDD:511.72, floating:177.60, worstDay:-266.40,
    daysLosing200:3, lossStreak:5, losingDayStreak:5, winStreak:6, winningDayStreak:6,
    averageMonthly:1161.84, averageTradingDay:59.58
  }),
  period:'1 Jan – 18 Dec 2026',
  averageHoldingTime:'56 min 13 sec',
  months:monthlyResults,
  losingMonths:monthlyResults.filter(month=>month.net<0).length
};

export const lastSixMonths = summary({
  trades:243, tradingDays:126, wins:108, losses:126, breakevenTrades:9,
  profitableDays:70, losingDays:55, breakevenDays:1,
  grossProfit:15674.37, grossLoss:-7345.28, eod:319.42, intraday:390.61,
  closedTradeDD:352.30, unrealizedPeakDD:463.50, floating:177.60, worstDay:-266.40,
  daysLosing200:3, lossStreak:5, losingDayStreak:5, winStreak:6, winningDayStreak:6,
  averageMonthly:1388.18, averageTradingDay:66.10
});

export const lastTwelveMonths = summary({
  trades:412, tradingDays:241, wins:181, losses:215, breakevenTrades:16,
  profitableDays:129, losingDays:109, breakevenDays:3,
  grossProfit:26709.98, grossLoss:-12676.30, eod:345.92, intraday:395.82,
  closedTradeDD:352.30, unrealizedPeakDD:511.72, floating:177.60, worstDay:-266.40,
  daysLosing200:3, lossStreak:5, losingDayStreak:5, winStreak:6, winningDayStreak:6,
  averageMonthly:1169.47, averageTradingDay:58.23
});
