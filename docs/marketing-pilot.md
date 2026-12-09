# PropLogAI marketing pilot

9 December 2026 · Local implementation · Signup and broadcast dispatch default to off

## Subscriber workflow

Public signup in the site footer requests Weekly Trading Insights only. A confirmation link expires after 24 hours. Opening the link does nothing until the recipient explicitly submits the confirmation form. Requests are limited to one per address per 30 minutes, five per client per hour and 20 confirmations per UTC day across this app. Confirmations consume transactional quota. This limit does not measure other applications' transactional traffic.

Verified users can choose six topics under Settings → Profile → Newsletters and marketing. Each change records consent source, topic list, timestamp and notice version. Saving an empty list opts out. Provider unsubscribe, bounce and complaint signals block further marketing. A provider block cannot be cleared from the preferences form. Personal journal reports remain independent.

## Admin workflow

1. Open Admin → Email marketing. Review Subscribers and Segments. Counts overlap. All subscribers includes every address with at least one active topic. Audience eligibility also requires the campaign topic.
2. A CSV with an Email column narrows a draft to matching opt-ins. It does not create consent. Matching happens in the browser. Exported addresses must be handled as private data.
3. Write a draft or open Journeys to prepare onboarding, expiring trial or inactivity messages. These are approval-based campaigns. There is no automatic repeat or drip sequence. Active Basic means activity within seven days. Inactivity uses the latest account creation, login or recorded trade creation. A verified tool lead is included in the lead segment only before registration. Active paid users are excluded from offers.
4. Review the message and eligible count, then schedule in the browser's local time. The campaign list displays UTC. New subscribers cannot enter an approved campaign. Consent changes invalidate previous approval for that contact. Changes during preparation can move the whole campaign to review. Start a new draft after reconciling the old one.
5. The worker prepares up to 15 contacts per invocation and makes a separate final verification pass. Due time starts preparation. With a one-minute scheduler a full list could take over an hour. Pause or cancel queued campaigns between batches. A campaign already submitted to Resend cannot be recalled here.
6. Submitted means accepted for processing. Signed webhook events provide unique email counts for delivery, clicks, bounces and complaints where available. Click metrics depend on provider tracking configuration. No open tracking or conversion attribution is added by this pilot. The admin list shows the 100 most recent campaigns.

## Staging activation

- The owner applies the idempotent migration in supabase/migrations/20261209_marketing.sql to the isolated staging project. Verify schema access for service_role, denial for ordinary users and the expected auth, subscriptions, trades, affiliates and tool_leads fields.
- Confirm the provider account is on the [free marketing plan](https://resend.com/docs/knowledge-base/account-quotas-and-limits). Never enable a paid upgrade or overages. Use a dedicated workspace with no other writers. Check for deleted contacts already counted this month. The ledger reserves current provider contacts plus distinct local reservations in a UTC calendar month, up to 1,000. It cannot discover historical deletions before installation or concurrent external changes. The free plan is the final cost safeguard.
- Set the existing Supabase and admin credentials server-side. Set NEXT_PUBLIC_APP_URL to the approved HTTPS site origin without a trailing slash. For confirmations set RESEND_API_KEY, RESEND_FROM and a controlled EMAIL_TEST_RECIPIENT in preview. Enable MARKETING_SIGNUP_ENABLED=true and rebuild to expose the footer. Test the signed-in preference form, link scanner GET, one-time POST and withdrawal.
- Configure Resend contact.updated, contact.deleted, email.delivered, email.clicked, email.bounced, email.complained and email.suppressed events for POST /api/marketing/webhook. Set MARKETING_WEBHOOK_SECRET to the signing secret. Verify a test signature and suppression before pilot approval.
- Configure RESEND_MARKETING_KEY with contacts, segments and broadcasts permissions, MARKETING_FROM, MARKETING_POSTAL_ADDRESS and a separate high-entropy MARKETING_CRON_SECRET. Set MARKETING_FREE_PLAN_VERIFIED=true only after checking the account. MARKETING_SEND_ENABLED=true enables approval and dispatch. Outside Vercel production only the exact EMAIL_TEST_RECIPIENT is eligible. Keep preview databases, API credentials and segments separate from production.
- An existing free scheduler may call GET /api/cron/marketing with Authorization Bearer MARKETING_CRON_SECRET. No schedule or remote configuration is installed. Avoid paid cron upgrades. Confirm a missing or incorrect bearer token returns 401.
- Test one approved campaign with the controlled inbox before rollout. Check the footer, unsubscribe, provider contacts, event counts and account quota. Reconcile any review status with the Resend dashboard before a new submission. An expired worker lease deliberately stops for review. Do not reuse campaign segments or change membership manually.
- To pause, stop the scheduler and disable MARKETING_SEND_ENABLED. Allow in-flight work to finish. Keep the webhook receiver and unsubscribe options available. Review consent, privacy notice, contact retention and sender details before public launch.

## Local checks

Run node --test tests/email-delivery.test.mjs tests/marketing.test.mjs. The disposable database test is node tests/marketing-db.cjs with @electric-sql/pglite available on NODE_PATH. The application has no new paid dependency. These tests use synthetic records and mocked HTTP only.
