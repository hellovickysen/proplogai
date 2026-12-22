import { demoCookie, validDemo } from '@/lib/onboarding/session.mjs';
import JournalVisit from '@/components/dashboard/JournalVisit';
import {readJournalOnboarding} from '@/lib/journal-onboarding';
import ReminderChoice from '@/components/dashboard/ReminderChoice';
import {remindersReady,tipAccount} from '@/lib/journal-tip-worker.mjs';
import { redirect } from 'next/navigation';
import { readGuide } from '@/lib/onboarding/guide.mjs';
import { cookies, headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import WorkspaceTour from '@/components/onboarding/WorkspaceTour';
import Sidebar from '@/components/layout/Sidebar';
import MobileNav from '@/components/layout/MobileNav';
import RiskFooter from '@/components/layout/RiskFooter';
import NotificationBell from '@/components/notifications/NotificationBell';
import Logo from '@/components/Logo';
import Link from 'next/link';
import { num, fmtMoney, fmtMoneyCompact, getTradingDate, pnlResult } from '@/lib/stats';
import { buildAccess } from '@/lib/plans';
import SubscriptionBanner from '@/components/ui/SubscriptionBanner';
import { sendEmail, isEmailConfigured } from '@/lib/email';
import { buildTrialEndingEmail } from '@/lib/subscription-emails';
import { notify, TYPES } from '@/lib/notifications';
import { ADMIN_EMAIL, createAdminClient } from '@/lib/supabase/admin';
import { queueAccountWelcome } from '@/lib/account-welcome.mjs';
import LazySearchBar from '@/components/layout/LazySearchBar';
import LiveClock from '@/components/layout/LiveClock';
import '@/app/dashboard/workspace.css';
import QuickActions from '@/components/layout/QuickActions';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import HeaderAvatar from '@/components/layout/HeaderAvatar';
import AccountSwitcher from '@/components/accounts/AccountSwitcher';
import AccountScopeGate from '@/components/accounts/AccountScopeGate';
import SmartHeader from '@/components/layout/SmartHeader';
import { getAccounts, getActiveAccountId, getAccountStats } from '@/lib/accounts';
import PwaInstallPrompt from '@/components/pwa/PwaInstallPrompt';

/* Admin notification types — excluded from user dashboard bell */
const ADMIN_NOTIF_TYPES = ['new_support_ticket', 'new_user_signup', 'ticket_user_replied', 'ticket_closed'];

export default async function DashboardShell({ children }) {
  const demo = headers().get('x-workspace-demo');
  const supabase = createClient();

  /* ── Step 1: Auth check (must happen first) ── */
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  if (demo && !validDemo(cookies().get(demoCookie)?.value,demo,user.id)) redirect('/dashboard');
  const isAdmin = user.email === ADMIN_EMAIL;
  const today = getTradingDate();

  /* ── Step 2: Parallel data fetch ──
   * Previously these ran sequentially (~10 round-trips, 5-7s).
   * Now they fire in a single parallel wave. */
  const notifQuery = (() => {
    let q = supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    for (const t of ADMIN_NOTIF_TYPES) { q = q.neq('type', t); }
    return q;
  })();

  const [
    prefsResult,
    subResult,
    notifCountResult,
    adminNotifCountResult,
    accountsData,
    activeAccountIdData,
    todayAccountStats,
    onboarding,
  ] = await Promise.all([
    supabase
      .from('user_preferences')
      .select('referred_by, referral_balance, avatar_url, full_name')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('subscriptions')
      .select('plan, status, trial_ends_at, renews_at, cancelled_at, billing_cycle, razorpay_subscription_id')
      .eq('user_id', user.id)
      .maybeSingle(),
    notifQuery,
    isAdmin
      ? supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('is_read', false)
          .in('type', ADMIN_NOTIF_TYPES)
      : Promise.resolve({ count: 0 }),
    getAccounts(supabase, user.id),
    getActiveAccountId(supabase, user.id),
    getAccountStats(supabase, user.id, today),
    demo ? null : readJournalOnboarding(user.id),
    demo ? null : queueAccountWelcome(user, createAdminClient),
  ]);

  const prefs = prefsResult?.data || {};
  const subscription = subResult?.data || null;

  /* ── Step 3: Derive all values from parallel-fetched data ── */

  // Plan access — replicate getUserAccess() logic inline to avoid
  // its internal duplicate user_preferences + subscriptions queries.
  // Elite when: admin, an active DB-only (no-card) trial, or a real paid sub.
  const isBeta = false; // beta program removed — access is driven by subscription
  const hasRazorpaySub = !!subscription?.razorpay_subscription_id;
  const isActiveSub = hasRazorpaySub && (subscription.status === 'active' || subscription.status === 'authenticated');
  const isTrialing = !!(subscription?.trial_ends_at && new Date(subscription.trial_ends_at) > new Date());
  const elite = isAdmin || isTrialing || isActiveSub;

  const access = buildAccess(elite ? 'elite' : 'basic', isBeta, isAdmin, {
    subscriptionStatus: subscription?.status || null,
    isTrialing,
    trialEndsAt: subscription?.trial_ends_at || null,
    renewsAt: subscription?.renews_at || null,
    razorpaySubscriptionId: subscription?.razorpay_subscription_id || null,
  });
  const planAccess = access.toJSON();

  // Notifications
  const notifCount = notifCountResult?.count || 0;
  const adminNotifCount = isAdmin ? (adminNotifCountResult?.count || 0) : 0;

  // Multi-account
  const isElite = access.canUse('multi_account');
  // Preserve a mounted invitation through the refresh immediately after a trade save.
  const invitation = !demo && !isAdmin && typeof onboarding?.firstTrade==='boolean' && remindersReady(process.env)
    ? await tipAccount(supabase,user).catch(()=>null) : null;
  const accounts = isElite ? (accountsData || []) : [];
  const activeAccountId = isElite ? (activeAccountIdData || null) : null;
  const todayPnl = activeAccountId
    ? (todayAccountStats[activeAccountId]?.pnl || 0)
    : Object.values(todayAccountStats).reduce((sum, account) => sum + account.pnl, 0);
  const tone = pnlResult(todayPnl).text;

  const initial = user.email ? user.email.charAt(0).toUpperCase() : '?';

  /* ── Step 5: Fire-and-forget side effects ──
   * These don't affect the rendered UI so they run in the background
   * without blocking the response. */
  const refCode = cookies().get('ref_code')?.value;
  if (!demo) Promise.resolve().then(async () => {
    if (prefsResult.error) return;
    try {
      const googleName = user.user_metadata?.full_name || user.user_metadata?.name;
      if (!prefsResult.data && (googleName || refCode)) {
        // A trader can reach the dashboard before any preferences have been saved.
        const { error } = await supabase.from('user_preferences').upsert(
          { user_id: user.id, ...(googleName ? { full_name: googleName } : {}) },
          { onConflict: 'user_id', ignoreDuplicates: true },
        );
        if (error) return;
      } else if (googleName && !prefs.full_name) {
        await supabase.from('user_preferences').update({ full_name: googleName }).eq('user_id', user.id);
      }

      // Referral cookie processing
      if (refCode && !prefs.referred_by) {
        const { data: refRow } = await supabase
          .from('referral_codes')
          .select('user_id, code')
          .eq('code', refCode)
          .maybeSingle();
        if (refRow && refRow.user_id !== user.id) {
          const { data: existingRef } = await supabase
            .from('referrals')
            .select('id')
            .eq('referred_user_id', user.id)
            .maybeSingle();
          if (!existingRef) {
            await supabase
              .from('user_preferences')
              .update({ referred_by: refCode })
              .eq('user_id', user.id);
            await supabase.from('referrals').insert({
              referrer_id: refRow.user_id,
              referred_user_id: user.id,
              referred_email: user.email || null,
              status: 'pending',
              reward_given: false,
            });
          }
        }
      }

      // Trial ending email: send once when 3 days or less remain
      if (isEmailConfigured() && subscription?.trial_ends_at && subscription?.status !== 'cancelled') {
        const trialEnd = new Date(subscription.trial_ends_at);
        const daysLeft = Math.ceil((trialEnd - new Date()) / (1000 * 60 * 60 * 24));
        if (daysLeft > 0 && daysLeft <= 3) {
          const { data: alreadySent } = await supabase
            .from('notifications')
            .select('id')
            .eq('user_id', user.id)
            .eq('type', 'trial_ending')
            .maybeSingle();
          if (!alreadySent) {
            const trialEmail = buildTrialEndingEmail({ trialEndsAt: subscription.trial_ends_at });
            await sendEmail({ to: user.email, subject: trialEmail.subject, html: trialEmail.html });
            await notify(supabase, user.id, TYPES.TRIAL_ENDING || 'trial_ending',
              'Trial ending soon',
              `Your free trial ends in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}. Subscribe to keep Elite features.`,
              { link: '/dashboard/settings?tab=billing' }
            );
          }
        }
      }
    } catch (e) {
      /* Non-critical — don't break dashboard */
    }
  });

  return (
    <div className="trader-workspace flex min-h-screen">
      <Sidebar startExpanded={process.env.WORKSPACE_TOUR_PREVIEW === '1'} email={user.email} fullName={prefs?.full_name || ''} avatarUrl={prefs.avatar_url} planAccess={planAccess} credits={prefs.referral_balance} isAdmin={isAdmin} adminNotifCount={adminNotifCount} />
      <div className="flex min-w-0 flex-1 flex-col">
        <SmartHeader>
          <div className="flex min-w-0 items-center gap-2 sm:shrink-0 sm:gap-3">
            <MobileNav email={user.email} avatarUrl={prefs.avatar_url} isAdmin={isAdmin} adminNotifCount={adminNotifCount} credits={prefs.referral_balance} fullName={prefs?.full_name || ''} planAccess={planAccess} />
            <Link href="/dashboard" className="sm:hidden flex-shrink-0">
              <Logo size={28} showWordmark={false} />
            </Link>
            <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 min-h-[36px]">
              <span className="font-mono text-xs uppercase tracking-wider text-white/55">Today</span>
              <span className={'font-mono text-xs font-semibold ' + tone}>{fmtMoney(todayPnl)}</span>
            </div>
            <AccountSwitcher accounts={accounts} activeAccountId={activeAccountId} todayStats={todayAccountStats} planAccess={planAccess} />
          </div>
          <LazySearchBar planAccess={planAccess} />
          <div className="ws-header-tools flex shrink-0 items-center gap-2 sm:gap-3">
            <LiveClock className="ws-header-clock flex" />
            {!demo && <NotificationBell initialCount={notifCount} excludeTypes={ADMIN_NOTIF_TYPES} />}
            <div className="col-start-2 flex min-h-9 items-center justify-self-end gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 sm:hidden">
              <span className={'font-mono text-xs font-semibold ' + tone}>{fmtMoney(todayPnl)}</span>
            </div>
            <div className="hidden sm:block">
              <HeaderAvatar email={user.email} fullName={prefs?.full_name || ''} avatarUrl={prefs.avatar_url} credits={prefs.referral_balance} isAdmin={isAdmin} adminNotifCount={adminNotifCount} planAccess={planAccess} />
            </div>
          </div>
        </SmartHeader>
        <WorkspaceTour key={user.id} userId={user.id} initial={{...readGuide(user), multiAccount:isElite}}>
          <main className="flex-1">{!demo && process.env.JOURNAL_TIPS_ENABLED==='true' && <JournalVisit key={user.id} owner={user.id} inApp={!!onboarding?.inApp} newSignup={!!onboarding?.newSignup} />}<SubscriptionBanner subscription={subscription} planAccess={planAccess} /><AccountScopeGate accounts={accounts} activeAccountId={activeAccountId}>
            {invitation && <div className="px-4 sm:px-6">
              <ReminderChoice key={user.id+invitation.id} owner={user.id} account={invitation.id} name={invitation.name}
                followup alreadyShown={!onboarding.firstTrade} />
            </div>}
            {children}
          </AccountScopeGate></main>
        </WorkspaceTour>
        <RiskFooter />
      </div>
      {!demo && <PwaInstallPrompt userId={user.id} />}
      <QuickActions />
      <MobileBottomNav />
    </div>
  );
}
