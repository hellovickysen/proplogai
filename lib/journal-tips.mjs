import { mail } from './branded-mail.mjs';
import { MIN_REVIEW_TRADES } from './coach-review.mjs';

const day=86400000;

// Select one current need. Imports, deleted entries and unknown visits never start a journey.
export function nextTip(s, now=Date.now()) {
  if (!s || !Array.isArray(s.done)) return null;
  const days=value=>(now-Date.parse(value))/day;
  const age=days(s.joined), inactive=days(s.seen), subscribed=days(s.opted);
  if (![age,inactive,subscribed].every(x=>Number.isFinite(x) && x>=0) || inactive>=14) return null;
  const once=kind=>s.done.includes(kind)?null:kind;
  if (s.history===false) {
    if (s.manual || age>=14) return null;
    if (age>=7 && inactive>=7 && subscribed>=7) return once('help');
    if (age>=2 && age<5 && subscribed>=1) return once('start');
    return null;
  }
  if (s.history!==true || !s.fresh || s.fresh!==s.manual || !s.action || !s.recent) return null;
  const saved=days(s.recent);
  if (!Number.isFinite(saved) || saved<0 || !Number.isFinite(days(s.action))) return null;
  // No absence reminders if a meaningful save is newer than the last visit.
  if (inactive>=3) {
    if (days(s.action)<inactive || saved<inactive) return null;
    if (inactive>=(s.frequent?7:9)) return once('return');
    if (s.frequent && inactive<7 && s.missing) return once('resume');
    return null;
  }
  if (age<=30 && s.trades===1 && s.missing===1 && saved>=1 && saved<3) return once('note');
  if (age<=30 && s.fresh>=MIN_REVIEW_TRADES && s.trades>=MIN_REVIEW_TRADES &&
      !s.reviewed && saved>=0.5 && saved<3) return once('coach');
  return null;
}

const messages={
  start:['One past trade is enough to start','Pick a trade you’ve already closed. You can leave the rest of your history for later.',
    'Log that one trade and finish the sentence “I entered because ___.”','Log a past trade','trades/new'],
  note:['What did you see before you entered?','Your first trade is in the journal. A month from now, the chart may be easier to recall than the decision.',
    'Open the trade and add one line. “I entered when I saw ___.” That’s enough for today.','Add a note','trades'],
  coach:['One question for your first review','You have enough recorded trades to request a Coach review.',
    'Ask yourself “Which part of my plan was hardest to follow?” Then compare the review with your notes.','Open Coach','coach'],
  resume:['Pick up with one sentence','You don’t have to catch up on every trade.',
    'Choose one entry and add a detail you’d want to remember next time. If you’re taking a break, this can wait.','Open my journal','trades'],
  return:['What would make your journal easier to use?','If the full routine feels like too much, try one question instead.',
    '“Which decision would I repeat?” Use a past trade. If you got stuck, reply with the step that slowed you down. Please leave trade details out.','Revisit a trade','trades'],
  help:['Did anything get in the way?','If you opened PropLogAI and weren’t sure where to begin, which part was confusing?',
    'Reply with one word, like “setup”, “import” or “journal”. No screenshots or account details needed.','Open support','support'],
};

export function tipMessage(kind,revision,name,address) {
  if (!Object.hasOwn(messages,kind) || !address?.trim()) throw new Error('Invalid journal tip');
  const [subject,copy,prompt,label,path]=messages[kind];
  const first=typeof name==='string' && name.trim().split(/\s+/)[0];
  const greeting=first && /^[\p{L}\p{M}’'-]{1,32}$/u.test(first) ? ['Hi '+first+','] : [];
  const link='https://proplogai.com/api/email/journal-tips/'+encodeURIComponent(revision);
  return {...mail({subject,title:subject,category:'Journal tips',blocks:[...greeting,copy,{title:'Try this',copy:prompt}],
    action:[label,'https://proplogai.com/dashboard/'+path],
    footer:'You chose journal tips in PropLogAI.\n'+address.trim(),optout:['Stop journal tips',link]}),
    headers:{'List-Unsubscribe':'<'+link+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}};
}
