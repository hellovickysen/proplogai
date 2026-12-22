# RedWick GoldPulse V1 launch

## Waitlist and welcome automation

1. Apply supabase/migrations/20261209_redwick_waitlist.sql, supabase/migrations/20261210_redwick_automation.sql, supabase/migrations/20261222_redwick_scheduler.sql and supabase/migrations/20261223_redwick_attribution.sql before deploying. These support registration, email dispatch and scheduling. Use isolated preview data and keep service credentials server-only.
2. Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and ADMIN_EMAIL. The /redwick form saves one normalized email, registration time, private unsubscribe token and unique RW code in public.redwick_waitlist. A signup also queues its welcome. Duplicate submissions never restart mail or override an opt-out. The public API allows 15 attempts per hashed source per hour. Development still writes to ignored .redwick-local files and sends nothing.
3. Visit /admin/redwick as the configured administrator for counts, paginated registrations, failed attempts and the active CSV. The export omits opted-out rows, codes, tokens and payment URLs. Protect downloaded emails and use them only for the requested launch communications.
4. On Vercel production configure RESEND_API_KEY and RESEND_FROM with a verified sender. Before enabling welcome emails, confirm the public /redwick/logo.png and /redwick/gold-candles-email.png URLs return images. The worker uses the approved raw HTML from lib/redwick/email.mjs and embeds gold-candles-email.png as the goldpulse-hero CID attachment, matching the delivered inbox test. Verify that the production cron route bundle includes the image and use a single controlled recipient to verify delivery. Confirm support@proplogai.com accepts replies. Preview deployments reject signups and cannot send.
5. Use Supabase pg_cron. Use an authorised single-use ticket for POST /api/cron/redwick?mode=test to send one welcome preview to EMAIL_TEST_RECIPIENT. The test never joins the audience. Use mode=test-status to check provider status. A regular tick can process pending opt-ins. Schedule select public.tick_redwick_worker() every minute under the name redwick-welcome. The worker skips idle requests and uses a single-use ticket. Check failures via public.redwick_ticks joined to net._http_response. Do not add a second scheduler.
6. Leave REDWICK_SALES_OPEN unset while collecting signups. Enable REDWICK_EMAIL_ENABLED=true only when ready to send welcome mail to all pending active subscribers. Test with an isolated list and a controlled address first. The authorisation check and environment gates must both pass. A mail provider ID records acceptance, not inbox delivery. Verify delivery and bounce suppression in Resend. Unsubscribe GET displays confirmation, POST suppresses further RedWick messages. The worker rechecks suppression before dispatch. In-flight messages can still arrive.

## Launch announcement

- The countdown never sends mail. At launch close signups by deploying REDWICK_SALES_OPEN=true with the indicator and checkout settings below. Use the actual waitlist closing instant for REDWICK_LAUNCH_AT in ISO 8601 with explicit UTC offset. Only earlier active registrations qualify. Any remaining welcome jobs are superseded by the launch announcement.
- Set REDWICK_EARLY_PRICE_INR to the approved discounted indicator price in whole rupees. The current database allows 1 through 19998. No public price is assumed. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET for the verified merchant. Enable REDWICK_LAUNCH_ENABLED=true only when the campaign and indicator are approved. Keep REDWICK_EMAIL_ENABLED=true. Redeploy after server configuration changes. At launch replace the redwick-welcome scheduled command with select public.tick_redwick_worker(false,true) to process launch jobs instead.
- Each launch recipient gets a dedicated non-partial Razorpay Payment Link with the RW code as its unique reference. The discounted price is applied automatically. It is not a coupon on the public checkout. Link creation disables Razorpay notification messages. Reconcile the reference, amount and registered email before fulfilment. These links can be forwarded. Deliver access only to the verified subscriber. Cancel unused links in Razorpay when ending the promotion.
- Stop the scheduler or disable REDWICK_EMAIL_ENABLED to pause. Each run processes up to 30 jobs. Leases and provider idempotency keys protect retries. After six attempts or 23 hours since first attempt, reconcile provider IDs and payment references manually before retrying. Never reset successful jobs. Existing unsubscribes stay active. Monitor the Supabase scheduler logs, Resend and the admin counts.

## Verification

Run node --test tests/redwick-email.test.mjs tests/redwick-postgres.test.mjs. Install @electric-sql/pglite locally with npm install --no-save --no-package-lock @electric-sql/pglite for the optional disposable database checks. Provider tests use mocks. Check the hosted signup, export permissions, real sender, payment amount and suppression path in a controlled pilot before promotion.

## Indicator checkout and fulfilment

- Keep REDWICK_SALES_OPEN unset for the waitlist. The countdown alone never activates sales.
- Before opening sales, confirm the indicator price, activation timing, refund policy, distribution rights and delivery process. Verify the merchant and the one-time payment amount on the Razorpay Payment Page.
- Set REDWICK_INDICATOR_URL to that page and REDWICK_INDICATOR_READY=true only when TradingView access can be delivered. Old payment page settings cannot open the new checkout. Rebuild after changes.
- The site does not verify payments or grant access automatically. Check captured status, currency, amount, product, customer email and payment ID in Razorpay. Prevent duplicate activation. Confirm the buyer’s TradingView username and grant indicator access. Never request passwords.
- Test duplicate charges, delivery failures, cancellations, refunds and revocation. Disable the hosted payment page and outstanding personal payment links if sales need to stop.

## Evidence

The current local GoldPulse V1 preview uses the combined Gold Pulse v1 TradingView backtest and the owner-supplied 2026 Performance workbook. Calendar 2026 contains 403 trades and 13,942.08 net pips through 18 December. Every completed month is profitable and December is partial. The six-month window contains 243 trades and 8,329.09 net pips. The rolling 12-month detail contains 412 trades and 14,033.68 net pips. The calendar-year totals and the rolling windows are labelled separately. Gross amounts are reconstructed from the original entry and exit prices, using a 0.10 gold price move per pip.

The cumulative chart starts at zero on 1 January 2026 and connects monthly totals through 18 December 2026. Drawdowns, streaks and day counts come from the supplied summary for each labelled window. The selected interactive replay fills match the latest combined export, with the archived history.json data providing their reference candles.

The two selected winning replays use OANDA fills on 24 March and 8 May 2026 over one-minute FTMO reference candles (server time plus 150 minutes to IST). Verify data redistribution rights and recheck the final TradingView script against the export before publishing.

## Waitlist conversion tracking

Use tagged campaign links, for example https://proplogai.com/redwick?utm_source=youtube&utm_medium=social&utm_campaign=goldpulse_launch. Explicit UTM identifiers take precedence over recognized social referral hosts. The first signup stores source, medium and campaign, and duplicates keep the original values. The admin RedWick page reports unique registrations by source and exports the three campaign columns. Existing registrations without attribution are grouped as untracked.

The landing page pushes redwick_waitlist_view, redwick_waitlist_cta and redwick_waitlist_submit_success into the existing GTM dataLayer. CTA events include redwick_cta_location. All three include redwick_source, redwick_medium and redwick_campaign. No submitted email is sent in these events. Configure GTM custom event triggers and GA4 event tags when analytics consent permits. Mark redwick_waitlist_submit_success as a key event for accepted form submissions. Duplicates may generate accepted submission events because the API avoids revealing whether an address already joined. Use the admin database counts for unique registrations by source. Verify configured tags in GTM Preview before enabling analytics collection. No external analytics container was changed in the local preview.
