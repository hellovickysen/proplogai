import { mail } from './branded-mail.mjs';

const billing = 'https://proplogai.com/dashboard/settings?tab=billing';
const date = value => value && Number.isFinite(Date.parse(value))
  ? new Date(value).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}) : null;

export function buildTrialEndingEmail({trialEndsAt}) {
  if (!date(trialEndsAt)) throw new Error('Missing trial end date.');
  const end = new Date(trialEndsAt).toLocaleString('en-US',{month:'long',day:'numeric',year:'numeric',
    hour:'numeric',minute:'2-digit',timeZone:'UTC',timeZoneName:'short'});
  return mail({category:'Elite trial', subject:'Your PropLogAI trial ends on '+end,
    title:'Your free trial is ending', preview:'Your account returns to Basic unless you upgrade.',
    blocks:[{rows:[['Trial ends',end],['Next plan','Basic']]},
      "If you haven't upgraded by then, your account will return to Basic. You won't be charged when this free trial ends."],
    action:['Manage subscription',billing]});
}

export function buildPaymentReceiptEmail({amount,currency,billingCycle,nextBillingDate}) {
  if (!Number.isSafeInteger(amount) || amount < 0 || !/^[A-Z]{3}$/.test(currency || ''))
    throw new Error('Missing or invalid payment amount or currency.');
  const money = new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'code'});
  const total = money.format(amount / 10 ** money.resolvedOptions().maximumFractionDigits);
  return mail({subject:'Payment received — PropLogAI Elite', category:'Billing receipt',title:'Payment received',
    preview:'Your PropLogAI Elite payment was successful.',
    blocks:['Thank you. We received your payment for PropLogAI Elite.',
      {rows:[['Amount paid',total],['Plan','Elite'],['Billing cycle',billingCycle],['Next billing date',date(nextBillingDate)]]}],
    action:['View billing details',billing]});
}

export function buildCancellationEmail({accessUntil}) {
  const end = date(accessUntil);
  return mail({category:'Billing',subject:'Subscription cancelled — PropLogAI',title:'Subscription cancelled',
    blocks:['Your PropLogAI Elite subscription has been cancelled.',
      ...(end ? [{rows:[['Billing period ends',end]]}] : []),
      'You can check your current access or resubscribe in Billing.'],action:['View subscription',billing]});
}

export function buildPaymentFailedEmail({errorMessage}) {
  return mail({category:'Billing',subject:'Payment failed — PropLogAI Elite',title:'Payment unsuccessful',
    blocks:["We couldn't process your Elite subscription payment.",
      ...(errorMessage ? [{title:'Payment details',copy:errorMessage}] : []),
      'Check your billing status and update your payment method if needed.'],action:['Check billing',billing]});
}

export function buildAffiliateApprovedEmail({name,referralUsername,commissionPct}={}) {
  const first = name?.trim().split(/\s+/)[0];
  return mail({category:'Partner program',subject:'Your PropLogAI partner application is approved',
    title:'Welcome to the partner program',
    blocks:[first ? 'Hi '+first+', your application has been approved.' : 'Your application has been approved.',
      ...(Number.isFinite(commissionPct) ? [{rows:[['Recurring commission',commissionPct+'%']]}] : []),
      ...(referralUsername ? [{title:'Your referral link',copy:'https://proplogai.com/ref/'+encodeURIComponent(referralUsername)}] : []),
      'Use your existing PropLogAI login to find your coupon and track referrals and earnings.'],
    action:['Open partner portal','https://partner.proplogai.com/dashboard']});
}
