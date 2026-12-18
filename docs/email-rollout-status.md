# PropLogAI email rollout

10 December 2026 · [Marketing dashboard](https://proplogai.com/admin/marketing) · [Account preferences](https://proplogai.com/dashboard/settings)

## Production checks

| Area | Evidence | Remaining check |
|---|---|---|
| Weekly Trading Insights | Gmail showed the confirmation and welcome in Inbox. A verified delivery event matched the welcome. The test address remains subscribed as requested. | Never send the old welcome draft to the whole list. |
| Signup and segments | Public signup and subscriber preferences are enabled. Consent is separate from billing, tool codes and personal reviews. | Keep campaign dispatch off until the sender, postal footer, provider permissions, test list and approval flow are verified. |
| Service worker | The authenticated production probe returned HTTP 200 with an empty job list. Both cron URLs returned 401 without credentials. The Supabase schedule ran successfully. | Check a real authorized job after release. An empty probe does not test inbox placement. |
| Delivery tracking | The admin summary counts reservations, delivery events, unresolved attempts, pending and failed jobs. | Signed delivery events are provider acknowledgements. Check mailbox placement independently. |
| Verification codes | The approved Gmail inbox received a production code. Resend reported delivery, the database stored its digest and the endpoint returned HTTP 400 for a deliberately incorrect code on an existing verified address. | Valid consumption and replay rejection passed in isolated PostgreSQL. The live code was left unused. |
| Password recovery | The live login form sent one request. Gmail Inbox and Resend both confirmed delivery from noreply@proplogai.com. The recovery URL points to the production Supabase verification endpoint and redirects to the app callback with Settings selected. | The one-use link was left untouched. No password was changed. The SMTP settings panel was still blocked by Chrome. |
| Billing | Simulations validated signature rejection, duplicate charges, currency and failure notices. A signed refund.processed event creates a review item, never an automatic refund email. Each refund ID is unique even for two partial refunds on one payment. | Verify Razorpay event subscriptions and notification settings in test mode. External cancellation and missed-event reconciliation remain separate work. Never create a live charge as a test. |
| Support and partners | Customer and staff transcript tests passed with simulated database and provider adapters. Delivery requests use the verified account address. A failed submission leaves the ticket open. | Live support delivery, grouped reply notices and payout updates are separate checks. |
| Personal review | Weekly review is opt-in. The previous local Monday–Sunday is counted for the selected eligible account. | Verify a real opted-in Monday run. A journal note count is sent without the journal text. |
| Coach and trial | [Change 18](https://github.com/hellovickysen/proplogai/pull/18) deployed the private Coach link and a requested no-card trial reminder. | Check a signed-in eligible account. Trial changes, payment and expiry must suppress stale reminders. |

## Operating limits

Resend showed Free with 100 per day and 3,000 per month. App reservations use rolling 24-hour and 31-day windows of 95 and 2,900. Optional mail stops at 75 and 2,500, leaving capacity for service messages. These counts cover this app's shared transport from activation. Supabase Auth, manual Resend activity and other applications can use additional quota. Check provider usage before a large test.

The Supabase job proplogai-service-email checks for eligible work every minute. It only calls the application when needed. The worker checks one-time credentials and processes at most five items per invocation. Do not add a second scheduler. Pause the schedule to stop new claims. Reconcile in-flight or uncertain submissions by provider ID before retrying. Never replay payment events to repair mail.

## Further work in order

1. Verify the final recovery landing screen in a disposable test session and review service summaries in the dashboard.
2. Validate billing against payment-provider test events. Check refunds under Email marketing → Refund notices. A refund must match a stored payment receipt and an unchanged, verified account address. Check for duplicate provider emails before approving a notice. Approval only queues email and never issues a payment. Add missed-event reconciliation and check payment reminders after recovery.
3. Marketing dispatch is deferred until a real business mailing address is available. Do not substitute a home or placeholder address. Then verify a controlled one-recipient campaign, provider unsubscribe, removal and delivery. Keep the weekly issue unscheduled until a specific campaign is approved.
4. Evaluate new-account setup, trial-ended messages, support replies, backup recovery alerts, partner payout updates and export notices against actual product events. No existing user should receive optional journeys without opting in.
5. Define retention for private outbox payloads and an independent outage alert destination. Retain the deduplication record when removing payloads.
