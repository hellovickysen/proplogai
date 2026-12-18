# RedWick launch

## Waitlist and welcome automation

1. Apply supabase/migrations/20261209_redwick_waitlist.sql, supabase/migrations/20261210_redwick_automation.sql and supabase/migrations/20261222_redwick_scheduler.sql before deploying. Both are required by the public registration endpoint. Use isolated preview data and keep service credentials server-only.
2. Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and ADMIN_EMAIL. The /redwick form saves one normalized email, registration time, private unsubscribe token and unique RW code in public.redwick_waitlist. A signup also queues its welcome. Duplicate submissions never restart mail or override an opt-out. The public API allows 15 attempts per hashed source per hour. Development still writes to ignored .redwick-local files and sends nothing.
3. Visit /admin/redwick as the configured administrator for counts, the latest 50 registrations, failed attempts and the active CSV. The export omits opted-out rows, codes, tokens and payment URLs. Protect downloaded emails and use them only for the requested launch communications.
4. On Vercel production configure RESEND_API_KEY and RESEND_FROM with a verified sender. Confirm support@proplogai.com accepts replies. Preview deployments reject signups and cannot send.
5. Use Supabase pg_cron. Use an authorised single-use ticket for POST /api/cron/redwick?mode=test to send one welcome preview to EMAIL_TEST_RECIPIENT. The test never joins the audience. Use mode=test-status to check provider status. A regular tick can process pending opt-ins. Schedule select public.tick_redwick_worker() every minute under the name redwick-welcome. The worker skips idle requests and uses a single-use ticket. Check failures via public.redwick_ticks joined to net._http_response. Do not add a second scheduler.
6. Leave REDWICK_SALES_OPEN unset while collecting signups. Enable REDWICK_EMAIL_ENABLED=true only when ready to send welcome mail to all pending active subscribers. Test with an isolated list and a controlled address first. The authorisation check and environment gates must both pass. A mail provider ID records acceptance, not inbox delivery. Verify delivery and bounce suppression in Resend. Unsubscribe GET displays confirmation, POST suppresses further RedWick messages. The worker rechecks suppression before dispatch. In-flight messages can still arrive.

## Launch announcement

- The countdown never sends mail. At launch close signups by deploying REDWICK_SALES_OPEN=true with the course and checkout settings below. Use the actual waitlist closing instant for REDWICK_LAUNCH_AT in ISO 8601 with explicit UTC offset. Only earlier active registrations qualify. Any remaining welcome jobs are superseded by the launch announcement.
- Set REDWICK_EARLY_PRICE_INR to the approved whole-rupee lifetime bundle price below 19999. No price is assumed. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET for the verified merchant. Enable REDWICK_LAUNCH_ENABLED=true only when the campaign and course are approved. Keep REDWICK_EMAIL_ENABLED=true. Redeploy after server configuration changes. At launch replace the redwick-welcome scheduled command with select public.tick_redwick_worker(false,true) to process launch jobs instead.
- Each launch recipient gets a dedicated non-partial Razorpay Payment Link with the RW code as its unique reference. The discounted price is applied automatically. It is not a coupon on the public checkout. Link creation disables Razorpay notification messages. Reconcile the reference, amount and registered email before fulfilment. These links can be forwarded. Deliver access only to the verified subscriber. Cancel unused links in Razorpay when ending the promotion.
- Stop the scheduler or disable REDWICK_EMAIL_ENABLED to pause. Each run processes up to 30 jobs. Leases and provider idempotency keys protect retries. After six attempts or 23 hours since first attempt, reconcile provider IDs and payment references manually before retrying. Never reset successful jobs. Existing unsubscribes stay active. Monitor the Supabase scheduler logs, Resend and the admin counts.

## Verification

Run node --test tests/redwick-email.test.mjs tests/redwick-postgres.test.mjs. Install @electric-sql/pglite locally with npm install --no-save --no-package-lock @electric-sql/pglite for the optional disposable database checks. Provider tests use mocks. Check the hosted signup, export permissions, real sender, payment amount and suppression path in a controlled pilot before promotion.

## Checkout

Use two separate fixed-price, one-time Razorpay Payment Pages. Collect the customer’s PropLogAI email and TradingView username. Do not collect passwords. Confirm the offer, amount, currency, refund terms and activation timing on each page.

| Server environment variable | When to set |
| --- | --- |
| REDWICK_SALES_OPEN | Leave unset for waitlist mode. Set to true only when ready to reveal pricing and open checkout |
| REDWICK_TRIAL_URL | The ₹99 seven-day trial page is ready and both trial grants can be fulfilled |
| REDWICK_BUNDLE_URL | The ₹19,999 bundle payment page is ready |
| REDWICK_COURSE_READY | Set to true only after confirming course delivery, community invites and booking availability |

Rebuild after changing values. Check both links in test mode before enabling sales. The page validates the destination host only. Confirm the actual prices and merchant in Razorpay. Disable the hosted payment pages as well as removing the URLs if sales need to stop.

## Fulfilment

The page does not provision accounts or verify payments. Before enabling sales, assign an operator or implement a verified payment workflow.

1. Check the captured payment, currency, amount and product in Razorpay. Record the payment ID once to prevent duplicate activation. Ignore screenshots as evidence.
2. Verify the email and TradingView account. Check any existing PropLogAI trial or subscription before granting access. Never shorten an existing membership or cancel a separate subscription.
3. For a trial, grant only the indicator and Elite for seven days from activation. Confirm both expiries. The ordinary PropLogAI signup trial is separate, so test new users explicitly.
4. For the bundle, grant lifetime indicator and course access, community invitation, three 30-minute bookings and 12 months of Elite. Email instructions and expiry dates. End only the promotional Elite grant at expiry. Renewal is optional and requires a separate purchase.
5. Test cancellation before activation, duplicate charges, delivery failures, refunds and revocation. Confirm the proposed refund policy, tax treatment, TradingView vendor eligibility and India-facing sales terms before launch.

## Evidence

The cumulative series in app/redwick/history.json uses 450 paired trades from the Hybrid V1.7 export (1.csv), 3 December 2025 through 3 December 2026. Signed exit minus entry prices multiplied by ten give pips. The totals match Hybrid-V1.7-full-review.html. Replays combine fills from selected winning trades 1 and 118 with separate one-minute FTMO candles for 3 December 2025 and 16 March 2026, offset by 3 hours 30 minutes and 2 hours 30 minutes respectively to IST. They are reconstructions, not TradingView screenshots. Check redistribution rights for the candle data and recheck the delivered script against the export before publishing.
