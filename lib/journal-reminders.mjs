import {mail} from './branded-mail.mjs';

// Only deliver the exercise the reader selected. No promotion, tracking link,
// third-party audience, journal text, trading result or account identifier.
const exercises={
  start:['First entry','Choose one closed trade. Describe the decision before you look at the result.',
    'I was waiting for ___. I entered when ___. The difference was ___.'],
  note:['Entry note','You asked for a reminder if the first entry was missing a note. Start with the last thing you noticed before deciding.',
    'I noticed ___. That mattered to me because ___.'],
  coach:['Five-entry review','Compare your recent entries. Mark each one as planned, changed or unclear. Which label came up most often?',
    'One thing I repeated was ___. A detail I want to record more consistently is ___.'],
  resume:['Unfinished note','You chose a three-day reminder for an unfinished note. Choose one past decision and add one detail you can still remember.',
    'Just before I decided, I saw ___. My reason at the time was ___.'],
  help:['First-week reflection','If a blank journal feels hard to start, describe one past decision in plain language. An approximate time is fine.',
    'The decision I remember was ___. At the time, I expected ___.'],
  return:['Review after a break','Choose one decision from before the break. Imagine the outcome had been different. Would you still make the same choice?',
    'I would keep ___ because ___. I would change ___ because ___.']
};
export function validReminderSelection(kinds) {
  return Array.isArray(kinds)&&kinds.length>0&&kinds.length<=6&&new Set(kinds).size===kinds.length&&
    kinds.every(k=>typeof k==='string'&&Object.hasOwn(exercises,k));
}
export function journalReminder(kind,revision,name){
  if(!Object.hasOwn(exercises,kind)||!revision)throw Error('Invalid reminder');
  const [title,body,prompt]=exercises[kind];
  const first=typeof name==='string'&&name.trim().split(/\s+/)[0];
  const hello=first&&/^[\p{L}\p{M}’'-]{1,32}$/u.test(first)?['Hi '+first+',']:[];
  const stop='https://proplogai.com/api/email/journal-tips/'+encodeURIComponent(revision);
  return {...mail({subject:'Your journal reminder · '+title,title,category:'Personal journal reminder',
    blocks:[...hello,body,{title:'Your exercise',copy:prompt}],
    footer:'You requested this exercise in your journal settings. You can pause reminders for 30 days in Settings.',
    optout:['Stop journal reminders',stop]}),
    headers:{'List-Unsubscribe':'<'+stop+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}};
}
