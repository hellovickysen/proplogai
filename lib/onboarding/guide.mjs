// Personal UI preferences only. These values never grant access to a feature.
const launch = Date.parse('2026-12-15T08:10:00Z');
export const events = ['account','strategy','calendar','analytics','share'];
export const answers = [
  ['first','sometimes','regularly'],
  ['track','rules','learn']
];

export function readGuide(user) {
  const data = user.user_metadata || {};
  const eligible = Date.parse(user.created_at) >= launch;
  const seen = data.pl_guide_seen === true;
  return {
    ask: eligible && !seen,
    enabled: eligible || seen || data.pl_guide_hidden === false,
    hidden: data.pl_guide_hidden === true,
    answers: answers.map((choices,i) => choices.includes(data['pl_answer_'+i]) ? data['pl_answer_'+i] : null),
    done: events.filter(name => data['pl_done_'+name] === true)
  };
}

export function guidePatch(input) {
  if (input?.action === 'welcome') return {pl_guide_seen:true};
  if (input?.action === 'hide' && typeof input.hidden === 'boolean') return {pl_guide_hidden:input.hidden};
  if (input?.action === 'complete' && events.includes(input.name)) return {['pl_done_'+input.name]:true};
  if (input?.action === 'answers' && Array.isArray(input.answers) &&
      answers.every((choices,i) => choices.includes(input.answers[i]))) {
    return {pl_answer_0:input.answers[0],pl_answer_1:input.answers[1]};
  }
  return null;
}
