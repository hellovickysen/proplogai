export const topics = {
  insights: 'Weekly Trading Insights', education: 'Trading psychology and discipline',
  updates: 'Product updates', blog: 'New articles', offers: 'Offers and discounts', partners: 'Partner updates',
};
export const segments = {
  all: 'All subscribers', newsletter: 'Newsletter readers', tool: 'Verified tool leads',
  new: 'Registered without trades', trial: 'Active trial', ending: 'Trial ends within 3 days',
  expired: 'Expired trial', basic: 'Active Basic', elite: 'Active Elite',
  inactive7: 'Inactive 7–29 days', inactive30: 'Inactive 30+ days',
  cancelled: 'Cancelled subscription', partner: 'Approved affiliates',
};
export const destinations = { '/dashboard': 'Open dashboard', '/dashboard/upgrade': 'View Elite',
  '/dashboard/rulebook': 'Open Rulebook', '/blogs/': 'Read the blog', '/tools': 'Explore tools', '/login': 'Sign in' };
export const templates = [
  ['insights', 'One question for your weekly review', 'Look at a recent trade. What did you plan before entering, and what changed during execution? Write down one decision you want to repeat.', '/dashboard'],
  ['education', 'Make one rule easier to follow', 'Choose one rule that was difficult to follow last week. Rewrite it as a short checklist you can review before your next session.', '/dashboard/rulebook'],
  ['blog', 'From the PropLogAI journal', 'Explore practical guides to journaling, trading psychology and reviewing your decisions.', '/blogs/'],
  ['offers', 'Explore PropLogAI Elite', 'Review the features and current pricing for Elite to see whether they fit your journaling routine.', '/dashboard/upgrade'],
];
export const journeys = [
  ['First journal entry','new','education','A simple first journal entry','Choose a trade you have already completed. Record your original plan, the decision you made and one lesson.','/dashboard'],
  ['Trial ending','ending','offers','Make the most of your remaining trial','Review the Elite features you have used. If you want to keep them, compare your options before the trial ends.','/dashboard/upgrade'],
  ['One week away','inactive7','education','A short review to restart your journal','Take five minutes to read your most recent entry and choose one habit to revisit.','/dashboard'],
  ['One month away','inactive30','education','Revisit your trading rules','Pick one rule from your Rulebook and check whether it still describes the process you want to follow.','/dashboard/rulebook'],
];
export function groups(c, now = Date.now()) {
  if (c.suppressed || !c.topics.length) return [];
  const list = ['all'];
  if (c.topics.includes('insights')) list.push('newsletter');
  if (c.tool && !c.registered) list.push('tool');
  if (!c.registered) return list;
  const remaining = Date.parse(c.trial_until) - now;
  const inactive = (now - Date.parse(c.last_activity)) / 86400000;
  if (!c.has_trade) list.push('new');
  if (c.partner) list.push('partner');
  if (c.paid) list.push('elite');
  else if (remaining > 0) {
    list.push('trial');
    if (remaining <= 3 * 86400000) list.push('ending');
  } else {
    if (remaining <= 0) list.push('expired');
    if (c.cancelled) list.push('cancelled');
    if (inactive < 7) list.push('basic');
  }
  if (inactive >= 30) list.push('inactive30');
  else if (inactive >= 7) list.push('inactive7');
  return list;
}

export function eligible(rows, campaign, now = Date.now()) {
  return rows.filter(c => c.topics.includes(campaign.topic) && groups(c, now).includes(campaign.segment)
    && (!campaign.selection || campaign.selection.includes(c.id))
    && (campaign.topic !== 'partners' || c.partner)
    && (!(campaign.topic === 'offers' || campaign.target === '/dashboard/upgrade') || !c.paid)
    && (!campaign.audience || campaign.audience[c.id] === c.revision));
}

export function validateDraft(d) {
  return d && Object.hasOwn(topics,d.topic) && Object.hasOwn(segments,d.segment)
    && Object.hasOwn(destinations,d.target) && (d.target !== '/dashboard/upgrade' || d.topic === 'offers')
    && typeof d.subject === 'string' && d.subject.trim() && d.subject.length <= 120
    && typeof d.body === 'string' && d.body.trim() && d.body.length <= 4000
    && !/[\r\n]/.test(d.subject) && !/[{}]/.test(d.subject+d.body);
}

const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function renderBroadcast(d, address) {
  if (!validateDraft(d) || !address) throw new Error('invalid_template');
  return '<div style="max-width:560px;margin:auto;padding:32px;background:#101522;color:#eef2ff;font:16px/1.6 Arial">' +
    '<strong style="color:#73e7dc">PropLogAI</strong><h1 style="font-size:24px">' + escape(d.subject) +
    '</h1><p>' + escape(d.body).replaceAll('\n','<br>') +
    '</p><p><a style="color:#73e7dc" href="https://proplogai.com' + d.target + '">' + destinations[d.target] +
    '</a></p><hr><small>' + escape(address) + '<br>You subscribed to ' + topics[d.topic] +
    '. <a style="color:#c4b5fd" href="{{{RESEND_UNSUBSCRIBE_URL}}}">Unsubscribe from marketing</a></small></div>';
}
