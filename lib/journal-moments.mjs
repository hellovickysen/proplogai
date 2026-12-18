// Keep the private comparison behind an explicit click in the signed-in dashboard.
export function journalMoment(trades,userId,accountId,joined,now=Date.now(),newSignup=false) {
  const day=86400000;
  const age=(now-Date.parse(joined))/day;
  if (!userId || !Number.isFinite(age) || age<0) return null;
  if (!trades.length && age<7) return {kind:'first'};
  if (newSignup && !trades.length && age<14) return {kind:'help'};
  if (newSignup && accountId && age<30 && trades.every(t=>t.user_id===userId && t.account_id===accountId)) {
    if (trades.length===1) {
      const trade=trades[0];
      const j=Array.isArray(trade.journal_entries)?trade.journal_entries[0]:trade.journal_entries;
      if(!j || (j.user_id===userId && !j.note?.trim() && !j.lesson?.trim()))return {kind:'missing',id:trade.id};
    }
    if(trades.length>=5)return {kind:'review'};
  }
  const notes=[];
  for (const trade of trades) {
    if (trade.user_id!==userId || !trade.account_id || (accountId && accountId!==trade.account_id)) continue;
    const journal=Array.isArray(trade.journal_entries)?trade.journal_entries[0]:trade.journal_entries;
    if (journal?.user_id!==userId || !journal.note?.trim()) continue;
    const at=Date.parse(journal.created_at);
    if (at>=Date.parse(joined) && at<=now) notes.push({at,id:trade.id,account:trade.account_id,note:journal.note.slice(0,280)});
  }
  notes.sort((a,b)=>a.at-b.at);
  if (accountId && notes.length===1 && now-notes[0].at<day && age<=30) return {kind:'note',id:notes[0].id};
  if (age<30 || age>=45 || !accountId || notes.length<2) return null;
  const first=notes[0],latest=notes.at(-1);
  if (first.at-Date.parse(joined)>=7*day || latest.at-first.at<14*day || first.id===latest.id) return null;
  return {kind:'month',first,latest};
}
