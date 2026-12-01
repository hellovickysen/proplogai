export const gradientText = { background: 'linear-gradient(120deg,#a78bfa,#22d3ee)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
export const gradientBtn = { background: 'linear-gradient(120deg,#a78bfa,#22d3ee)' };

export const featureStages = [
  {
    id: 'log', action: 'Log', subject: 'a trade', heading: 'Why did you take the entry?',
    features: [
      ['One-tap trade logging', 'Record the pair, direction, session and P&L while the trade is fresh.'],
      ['Rulebook discipline', 'Save your setups and mark which rules you followed on each trade.'],
      ['Psychology tracking', 'Tag how you felt at entry. Look back at the trades you took while tilted.'],
      ['Smart filters', 'Find trades that share a setup, session, result or emotion.'],
    ],
  },
  {
    id: 'review', action: 'Review', subject: 'a session', heading: 'Which decisions keep showing up?',
    features: [
      ['P&L calendar', 'Open a day on the calendar to see the trades behind its result.'],
      ['Propol trade analysis', 'See the journal evidence behind your discipline, psychology, performance and execution scores.'],
      ['Propol monthly review', 'Review five coaching scores, recurring mistakes and an action plan drawn from your entries.'],
      ['Shareable P&L cards', 'Download a branded card when you want to share a session’s result.'],
    ],
  },
  {
    id: 'track', action: 'Track', subject: 'a challenge', heading: 'What do you have to show for the fees?',
    features: [
      ['Expense tracker', 'Compare challenge fees, activations and renewals with payouts from each firm.'],
      ['Trophy Wall & proof', 'Save challenge passes, funded certificates and payout milestones together.'],
      ['Public trader profile', 'Choose whether to share your calendar, trade history, payouts and trophies.'],
      ['Referral rewards', 'Share your invite link. You both earn platform credit when the new trader logs three trades.'],
    ],
  },
];
