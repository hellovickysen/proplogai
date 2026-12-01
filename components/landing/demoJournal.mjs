// Handwritten fictional records used only in public product examples.
// Each row is a January session followed by its individual trade results in USD.
const sessions = [
  [1, -55, 90, -25], [4, -40, 125, 55], [5, 60, -75, -40], [6, -45, 105],
  [7, -75, 85, 55], [8, 140, -40, 70], [11, -85, -60, 100], [12, 30, -65, 95],
  [13, -50, 125], [14, -70, -50, 45], [15, 145, 80, -50], [18, -40, 80, 35],
  [19, 105, -80], [20, -100, -65, 55], [21, 70, -40, 100], [22, -60, 125, 70],
  [25, 75, 40, -90], [26, -45, 85], [27, 90, -55, 65], [28, -75, 95, 35],
  [29, 100, -40, 55],
];

const month = '2027-01';
const missingSetup = new Set([2, 7, 13, 18, 22, 26, 30, 34, 39, 42, 46, 50, 55]);
const sizeChanged = new Set([4, 9, 14, 18, 25, 31, 39, 47, 54]);
const percent = (count, total) => Math.round(100 * count / total);
export const money = (value) => value.toLocaleString('en-US', {style: 'currency', currency: 'USD'});

export const demoTrades = sessions.flatMap(([day, ...trades]) => trades.map((pnl, index) => ({
  trade_date: month + '-' + String(day).padStart(2, '0'),
  pnl,
  afterLoss: index > 0 && trades[index - 1] < 0,
}))).map((trade, index) => ({
  ...trade, keptSetup: !missingSetup.has(index + 1), keptSize: !sizeChanged.has(index + 1),
}));

const checksBySession = new Map();
for (const { trade_date, keptSetup, keptSize } of demoTrades) {
  const session = checksBySession.get(trade_date) ?? { date: trade_date, met: 0, checks: 0 };
  session.met += Number(keptSetup) + Number(keptSize);
  session.checks += 2;
  checksBySession.set(trade_date, session);
}
export const demoRuleSessions = Array.from(checksBySession.values(), session => ({
  ...session, rate: percent(session.met, session.checks),
}));

export const demoExpenses = [
  { firm: 'Demo Firm A', day: '01', type: 'new', cost: 185 },
  { firm: 'Demo Firm B', day: '03', type: 'new', cost: 135 },
  { firm: 'Demo Firm A', day: '10', type: 'activation', cost: 95 },
  { firm: 'Demo Firm B', day: '16', type: 'renewal', cost: 65 },
];
export const demoPayouts = [
  { firm: 'Demo Firm A', day: '21', amount: 175 },
  { firm: 'Demo Firm A', day: '28', amount: 255 },
];
export const demoTrophies = [
  { firm: 'Demo Firm A', day: '28', category: 'payout', title: 'Second payout', caption: '$255.00' },
  { firm: 'Demo Firm A', day: '21', category: 'payout', title: 'First payout', caption: '$175.00' },
  { firm: 'Demo Firm A', day: '10', category: 'funded', title: 'Funded account', caption: 'Account opened' },
  { firm: 'Demo Firm A', day: '08', category: 'challenge_pass', title: 'Challenge pass', caption: 'Evaluation complete' },
];

const followedPlan = trade => trade.keptSetup && trade.keptSize;
const followUps = demoTrades.filter(trade => trade.afterLoss);
const checked = followUps.filter(followedPlan).length;
const setupChecks = demoTrades.filter(trade => trade.keptSetup).length;
const sizeChecks = demoTrades.filter(trade => trade.keptSize).length;
const fees = demoExpenses.reduce((sum, row) => sum + row.cost, 0);
const payouts = demoPayouts.reduce((sum, row) => sum + row.amount, 0);
export const demoJournal = {
  month, period: 'Jan 2027', trades: demoTrades.length,
  netTrading: demoTrades.reduce((sum, trade) => sum + trade.pnl, 0),
  checked, followUps: followUps.length, postLoss: percent(checked, followUps.length),
  ruleAdherence: percent(setupChecks + sizeChecks, demoTrades.length * 2),
  setupAdherence: percent(setupChecks, demoTrades.length),
  sizeAdherence: percent(sizeChecks, demoTrades.length),
  fees, payouts, firmNet: payouts - fees,
  firms: new Set([...demoExpenses, ...demoPayouts].map(row => row.firm)).size,
  payoutCount: demoPayouts.length, trophies: demoTrophies.length,
};
