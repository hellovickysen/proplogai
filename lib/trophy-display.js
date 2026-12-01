export const trophyCategories = [
  { value: 'payout', label: 'Payout certificate' },
  { value: 'challenge_pass', label: 'Challenge pass' },
  { value: 'funded', label: 'Funded certificate' },
  { value: 'other', label: 'Other achievement' },
];

export function categoryLabel(category) {
  return trophyCategories.find(item => item.value === category)?.label || 'Achievement';
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
});

export function milestoneDate(trophy) {
  const value = trophy.trophy_date || trophy.created_at;
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date);
}
