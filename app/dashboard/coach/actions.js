"use server";

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { analyzeCoachReport } from '@/lib/ai';
import { sendEmail, isEmailConfigured } from '@/lib/email';
import { notify, TYPES } from '@/lib/notifications';
import { getUserAccess } from '@/lib/plans';
import { getUserTradeContext } from '@/lib/tradeContext';
import { MIN_REVIEW_TRADES } from '@/lib/coach-review.mjs';

/** Rate limiter: max 5 coach reports per hour per user (burst protection) */
const coachRateLimit = new Map();
function checkCoachRate(userId) {
  const now = Date.now();
  const entry = coachRateLimit.get(userId);
  if (!entry || now - entry.start > 60 * 60 * 1000) {
    coachRateLimit.set(userId, { start: now, count: 1 });
    return true;
  }
  if (entry.count >= 5) return false;
  entry.count++;
  return true;
}

export async function generateCoachReport() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'You must be signed in.' };
  if (!checkCoachRate(user.id)) return { error: 'Rate limit reached. You can generate up to 5 reports per hour.' };

  // Plan-based limit check
  const access = await getUserAccess(supabase, user);
  if (!access.canUse('coach_report')) return { error: 'Propol AI reviews require the Elite plan.' };
  const { remaining } = await access.remaining('coach_report', supabase, user.id);
  if (remaining <= 0 && access.plan === 'basic' && !access.isBeta && !access.isAdmin) {
    return { error: 'You\'ve used your monthly Propol review. Upgrade to Elite for weekly reviews.' };
  }

  // Determine trade depth based on plan
  const depth = access.effectivePlan === 'elite' ? 90 : 30;

  const { data: trades } = await supabase
    .from('trades')
    .select('id, pair, direction, entry_price, exit_price, stop_loss, lot_size, pnl, setup, setup_id, setup_followed, no_setup_reason, timeframe, session, trade_date, opened_at, closed_at, created_at')
    .eq('user_id', user.id)
    .order('trade_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(depth);
  const list = trades || [];
  if (list.length < MIN_REVIEW_TRADES) {
    return { error: `Log at least ${MIN_REVIEW_TRADES} trades first so Propol has enough patterns to analyze.` };
  }

  const ids = list.map((t) => t.id);
  const { data: journals } = await supabase.from('journal_entries').select('id, trade_id, note, lesson, emotions, tags, confidence, created_at').in('trade_id', ids);
  const jmap = {};
  (journals || []).forEach((j) => {
    jmap[j.trade_id] = j;
  });

  // Build user context for personalized analysis
  const context = await getUserTradeContext(supabase, user.id, { depth });

  let report;
  try {
    report = await analyzeCoachReport(list, jmap, context);
  } catch (e) {
    return { error: (e && e.message) || 'AI report failed.' };
  }

  // Always INSERT new reports (keep history for progress tracking)
  const row = {
    user_id: user.id,
    trade_id: null,
    type: 'coach_report',
    summary: report.headline || null,
    mistakes: report,
    severity: list.length,
  };

  const { error } = await supabase.from('ai_insights').insert(row);
  if (error) return { error: error.message };

  // ── Notification ──
  await notify(supabase, user.id, TYPES.AI_COACH_REPORT, 'Propol Review Ready', report.headline || 'Your AI coaching review is ready', { link: '/dashboard/coach' });

  revalidatePath('/dashboard/coach');
  revalidatePath('/dashboard');
  return { ok: true };
}

/** Send the latest coach report to the user's email */
export async function sendCoachReportEmail() {
  if (!isEmailConfigured()) {
    return { error: 'Email is not configured yet.' };
  }

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: 'You must be signed in.' };

  // Plan check — email reports are Elite-only
  if (!user.email_confirmed_at || !user.email) return { error: 'Verify your email before requesting a report.' };
  const access = await getUserAccess(supabase, user);
  if (!access.canUse('email_coach')) return { error: 'Email coach reports require the Elite plan.' };

  // Fetch the latest coach report
  const { data: insight } = await supabase
    .from('ai_insights')
    .select('id, summary, mistakes, severity, created_at')
    .eq('user_id', user.id)
    .eq('type', 'coach_report')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!insight || !insight.mistakes) {
    return { error: 'No PropLogAI review found. Generate one first.' };
  }

  const link = 'https://proplogai.com/dashboard/coach?tab=review';
  const html = '<h1>Your PropLogAI Coach review</h1><p>Sign in to read your saved reviews. Your trade details stay in your account.</p><a href="'+link+'">Open my reviews</a>';

  const result = await sendEmail({
    to: user.email,
    subject: '✦ Your PropLogAI Coach Review',
    text: 'Sign in to read your saved PropLogAI Coach reviews: ' + link,
    idempotencyKey: 'coach/' + insight.id + '/' + Math.floor(Date.now()/60000),
    html,
  });

  if (!result.ok) return { error: result.error };
  return { ok: true };
}
