export const name = 'RedWick GoldPulse V1';
export const disclaimer = 'Past results do not guarantee future results.';

const twoDecimals = value => Math.round(value * 100) / 100;
export const formatPips = value => value.toLocaleString('en-US', {
  minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero'
});

// Supplied New York backtest, with $1 of reported P&L equal to one pip.
export const monthlyResults = [
  {date:'2025-12-31', label:'Dec ’25*', trades:3, net:-292.35},
  {date:'2026-01-31', label:'Jan', trades:4, net:451.25},
  {date:'2026-02-28', label:'Feb', trades:0, net:0},
  {date:'2026-03-31', label:'Mar', trades:2, net:400},
  {date:'2026-04-30', label:'Apr', trades:11, net:115.65},
  {date:'2026-05-31', label:'May', trades:15, net:483.63},
  {date:'2026-06-30', label:'Jun', trades:14, net:1600},
  {date:'2026-07-31', label:'Jul', trades:27, net:798.97},
  {date:'2026-08-31', label:'Aug', trades:4, net:494.10},
  {date:'2026-09-30', label:'Sep', trades:15, net:149.08},
  {date:'2026-10-31', label:'Oct', trades:11, net:889.49},
  {date:'2026-11-30', label:'Nov', trades:23, net:1456.40},
  {date:'2026-12-17', label:'Dec ’26*', trades:12, net:30.75}
];

let total=0;
export const monthlyEquity = [['2025-12-18',0], ...monthlyResults.map(({date,net}) => {
  total += Math.round(net*100);
  return [date,total/100];
})];

const months2026 = monthlyResults.slice(1);
export const calendar2026 = {
  period:'1 Jan – 17 Dec 2026',
  months:months2026,
  trades:months2026.reduce((sum,month)=>sum+month.trades,0),
  net:formatPips(twoDecimals(months2026.reduce((sum,month)=>sum+month.net,0))),
  losingMonths:months2026.filter(month=>month.net<0).length
};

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

export const backtest = summary({
  period:'18 Dec 2025 – 17 Dec 2026',
  trades:141, tradingDays:103, wins:69, losses:72, profitableDays:67, losingDays:36,
  grossProfit:12941.66, grossLoss:-6364.69, eod:325.45, intraday:453.30,
  floating:159.25, worstDay:-233.95, lossStreak:4, losingDayStreak:2,
  winStreak:6, winningDayStreak:6
});

export const lastSixMonths = summary({
  trades:99, tradingDays:72, wins:48, losses:51, profitableDays:46, losingDays:26,
  grossProfit:8885.57, grossLoss:-4266.78, eod:325.45, intraday:438.96,
  floating:159.25, worstDay:-233.95, lossStreak:4, losingDayStreak:2,
  winStreak:6, winningDayStreak:5
});
