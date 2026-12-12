// Planning data for Kit. No contact sync, scheduling or send calls.
export const series = [
  { day:7, topic:'Journal', subject:'Would you still give that trade an A if it lost?',
    preview:'Cover the result before you grade your entry.',
    body:'You waited for the candle to close. The trade lost. The next time, you jumped in early and made money. Which decision would you repeat?',
    prompt:'Cover the result of one trade. Write down your entry rule and what you actually did. Give the decision a grade.',
    close:'Uncover the result. If your grade changed, what did the outcome make you forgive?',
    button:'See the journal fields',slug:'trading-journal-fields'},
  { day:14, topic:'Psychology', subject:'What happened ten seconds before you clicked?',
    preview:'Find the cue that made you rush or hesitate.',
    body:'“I got impatient” is hard to spot in real time. “I switched to a faster chart while I waited” is something you can catch.',
    prompt:'Pick one entry that felt rushed. Write the last thing you saw, the next thing you did and the feeling in between.',
    close:'Underline the earliest clue you could notice again. Keep that line beside your next journal entry.',
    button:'See how to log emotions',slug:'tracking-trading-emotions'},
  { day:21, topic:'Rules', subject:'Could someone else check your rule?',
    preview:'Turn a vague intention into one yes-or-no question.',
    body:'Two people can read “be patient” and disagree about whether you were. A rule you can check against a screenshot makes the review much easier.',
    prompt:'Take one rule from your notes. Rewrite it as a question. For example, “Had the candle closed when I entered?”',
    close:'Try answering from one old screenshot. If you have to guess, add the missing detail to your journal.',
    button:'Build a clearer rulebook',slug:'prop-firm-trading-rulebook'},
  { day:28, topic:'Review', subject:'Which decision deserves another week?',
    preview:'Use three notes to pick a single focus.',
    body:'Open three recent entries. Look for one decision you made twice. It might be a habit you want to keep.',
    prompt:'Finish this sentence. “When I saw ___, I usually ___. Next time, I’ll check ___.”',
    close:'Put that line at the top of next week’s journal. If you only have one entry, use that one and see whether the pattern repeats.',
    button:'Use the weekly review template',slug:'weekly-trading-review-template'},
].map(issue=>({...issue,url:'https://proplogai.com/blogs/'+issue.slug+
  '?utm_source=kit&utm_medium=email&utm_campaign=weekly_trading_insights&utm_content=day_'+issue.day}));

// Offline report only. Use confirmed consent for this subscription period and
// manually screened, issue-level events. No address, trade data or open pixel needed.
export function newsletterSegment(contact, now=Date.now()) {
  const day = 86400000;
  const since = Date.parse(contact.confirmedAt);
  if (contact.active !== true || contact.suppressed !== false || !Array.isArray(contact.topics) ||
      !contact.topics.includes('insights') || !Number.isFinite(since) || since>now) return 'Excluded';
  if (contact.reportingComplete !== true || !Array.isArray(contact.events)) return 'Unmeasured';
  const events = contact.events.filter(e=>e.channel==='insights' && e.issue &&
    Date.parse(e.at)>=Math.max(since,now-28*day) && Date.parse(e.at)<=now);
  const issues = new Set(events.filter(e=>e.kind==='delivered').map(e=>e.issue));
  const actions = events.filter(e=>issues.has(e.issue) && e.reviewed===true &&
    (e.kind==='reply' || e.kind==='content_click'));
  if (actions.some(e=>e.kind==='reply') || new Set(actions.map(e=>e.issue)).size>=2) return 'Highly engaged';
  if (actions.length) return 'Engaged';
  if (now-since<7*day) return 'New';
  if (issues.size<4) return 'Observing';
  return 'Quiet';
}
