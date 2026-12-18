import { sendEmail } from './mail-transport.mjs';
import { mail } from './branded-mail.mjs';
export { sendEmail, isEmailConfigured } from './mail-transport.mjs';

const categories = {
  bug: 'Bug report', platform_issue: 'Platform issue', feature_request: 'Feature request',
  general_support: 'General support', account_billing: 'Account / billing',
};
const number = ticket => ticket.ticket_number ? '#'+String(ticket.ticket_number).padStart(3,'0') : '';
const support = 'https://proplogai.com/dashboard/support';

function entry(who,when,copy) {
  const time = when && Number.isFinite(Date.parse(when)) ? new Date(when).toLocaleString('en-US',{
    dateStyle:'medium',timeStyle:'short',timeZone:'UTC'})+' UTC' : '';
  return {title:[who,time].filter(Boolean).join(' · '),copy};
}

export function transcript(ticket,replies) {
  return mail({subject:'Your PropLogAI support transcript',category:'Support',title:'Your conversation',
    preview:'Here is the copy of your support conversation you requested.',
    blocks:[{rows:[['Ticket',number(ticket)],['Subject',ticket.subject],
      ['Category',categories[ticket.category] || ticket.category]]},
      entry('You',ticket.created_at,ticket.description),
      ...replies.map(r=>entry(r.sender_role==='admin'?'Support':'You',r.created_at,r.message))],
    note:'Keep this copy for your records. You can start a new request from Support.',
    action:['Open support',support]});
}

export function resolved(ticket) {
  const ref = number(ticket);
  return mail({subject:['PropLogAI ticket',ref,'resolved'].filter(Boolean).join(' '),
    category:'Support',title:'Your ticket is resolved',blocks:[
      {rows:[['Ticket',ref],['Subject',ticket.subject]]},
      'Our team marked this issue as resolved. If you still need help, reply to the ticket in your dashboard to reopen it.'],
    action:['View my tickets',support]});
}

export async function sendTicketTranscript(toEmail,ticket,replies) {
  if (!toEmail) return {ok:false,error:'No email address.'};
  return sendEmail({to:toEmail,...transcript(ticket,replies),idempotencyKey:'transcript/'+ticket.id});
}

export async function sendTicketResolvedEmail(toEmail,ticket) {
  if (!toEmail) return {ok:false,error:'No email address.'};
  return sendEmail({to:toEmail,...resolved(ticket),idempotencyKey:'resolved/'+ticket.id});
}

// Never include private trading data or model output in the notification.
export function coachMessage() {
  return mail({subject:'Your PropLogAI Coach review',category:'Coach',title:'Your review is ready',
    blocks:['Sign in to read your saved Coach reviews. Your trade details stay in your account.'],
    action:['Open my reviews','https://proplogai.com/dashboard/coach?tab=review']});
}

export function toolMessage(code) {
  return mail({subject:'Your PropLogAI verification code',category:'Email verification',
    title:'Verify your email',preview:'Your code expires in 10 minutes.',
    blocks:['Enter this code in the tool to view your results.',{code:String(code)},'This code expires in 10 minutes. Never share it with anyone.'],
    note:"If you didn't request this code, you can ignore this email."});
}
