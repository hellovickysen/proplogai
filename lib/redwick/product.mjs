export const name = 'RedWick GoldPulse V1';
export const disclaimer = 'Past results do not guarantee future results.';

const twoDecimals = value => Math.round(value * 100) / 100;
export const formatPips = value => value.toLocaleString('en-US', {
  minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero'
});

// Gold Pulse v1.4 combined TradingView backtest. Values are expressed in pips.
export const monthlyResults = [
  {date:'2026-01-31', label:'Jan', trades:29, net:632.57},
  {date:'2026-02-28', label:'Feb', trades:18, net:360.71},
  {date:'2026-03-31', label:'Mar', trades:24, net:1447.71},
  {date:'2026-04-30', label:'Apr', trades:34, net:639.59},
  {date:'2026-05-31', label:'May', trades:37, net:1477.70},
  {date:'2026-06-30', label:'Jun', trades:35, net:3101.29},
  {date:'2026-07-31', label:'Jul', trades:54, net:1396.08},
  {date:'2026-08-31', label:'Aug', trades:26, net:666.48},
  {date:'2026-09-30', label:'Sep', trades:39, net:327.17},
  {date:'2026-10-31', label:'Oct', trades:38, net:1166.38},
  {date:'2026-11-30', label:'Nov', trades:42, net:2317.75},
  {date:'2026-12-31', label:'Dec', trades:50, net:544.04}
];

// Retain the previously published 2025 results for the two-year chart.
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
    trades:426, tradingDays:242, wins:190, losses:219, breakevenTrades:17,
    profitableDays:131, losingDays:108, breakevenDays:3,
    grossProfit:27094.86, grossLoss:-13017.39, eod:345.92, intraday:421.92,
    closedTradeDD:352.30, unrealizedPeakDD:511.72, floating:177.60, worstDay:-266.40,
    daysLosing200:4, lossStreak:5, losingDayStreak:5, winStreak:4, winningDayStreak:6,
    averageMonthly:1173.12, averageTradingDay:58.17
  }),
  period:'1 Jan – 31 Dec 2026',
  averageHoldingTime:'55 min 03 sec',
  months:monthlyResults,
  losingMonths:monthlyResults.filter(month=>month.net<0).length
};

export const lastSixMonths = summary({
  trades:249, tradingDays:126, wins:107, losses:132, breakevenTrades:10,
  profitableDays:67, losingDays:58, breakevenDays:1,
  grossProfit:14261.12, grossLoss:-7843.22, eod:335.62, intraday:421.92,
  closedTradeDD:352.30, unrealizedPeakDD:463.50, floating:177.60, worstDay:-266.40,
  daysLosing200:3, lossStreak:5, losingDayStreak:5, winStreak:4, winningDayStreak:6,
  averageMonthly:1069.65, averageTradingDay:50.94
});

export const lastTwelveMonths = calendar2026;
