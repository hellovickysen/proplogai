export const PURCHASE_LABELS = { new: 'New Purchase', renewal: 'Renewal', activation: 'Activation' };

function newestFirst(a, b) {
  return (b.date || '').localeCompare(a.date || '') ||
    (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0);
}

export function recentPropActivity(expenses, payouts, limit, perTypeLimit = limit) {
  const costs = expenses
    .map(expense => ({ ...expense, type: 'expense', date: expense.expense_date, amt: expense.total_cost }))
    .sort(newestFirst)
    .slice(0, perTypeLimit);
  const receipts = payouts
    .map(payout => ({ ...payout, type: 'payout', date: payout.payout_date, amt: payout.amount }))
    .sort(newestFirst)
    .slice(0, perTypeLimit);

  return [...costs, ...receipts].sort(newestFirst).slice(0, limit);
}
