export const threeDays = 72*3600000;
export async function eligibleTrial(db,user,now=Date.now()) {
  if (!user?.email_confirmed_at || !user.email || user.email===process.env.ADMIN_EMAIL) return null;
  const [pref,sub] = await Promise.all([
    db.from('user_preferences').select('is_admin').eq('user_id',user.id).maybeSingle(),
    db.from('subscriptions').select('trial_ends_at,razorpay_subscription_id').eq('user_id',user.id).maybeSingle(),
  ]);
  if (pref.error || sub.error) throw new Error('Trial lookup failed');
  const end=Date.parse(sub.data?.trial_ends_at);
  return !pref.data?.is_admin && !sub.data?.razorpay_subscription_id && end>now ? end : null;
}
export function trialDue(end,job,now) {
  return end && end===job.payload.end && end>now && end-now<=threeDays && job.state==='working';
}
