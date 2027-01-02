# RedWick admin · Gold Pulse customer email

Local implementation for /admin/redwick · 2 January 2027 · No production rollout

The waitlist is closed. The registration endpoint returns 410, the public signup and countdown are removed and the scheduled worker processes customer orders only. Existing waitlist records and old unsubscribe links are preserved. No former registrant enters a customer sequence without a separately verified purchase.

## Try it locally

Open **Gold-Pulse.html** in the review folder. All names, payments, times and delivery outcomes are examples. No credentials, customer data, API calls, provider sends or local storage are required. The clock starts at 11 am IST on 4 January 2027. Reset restores the examples.

1. In Orders, choose **ChartRiver**, type `ChartRiver`, choose **Use current time**, tick the grant confirmation and choose **Send access granted + setup guide**. The ten-day period begins at the entered time. For a real order this confirmation requires an actual grant.
2. Open **Customer page** to confirm setup or send a help request. Check Orders for the result. Choose **Meera** to try entering a missing username.
3. Select **Emails** to review all eleven templates. Try Phone and Text. The sample links are disabled. In production the admin template browser uses sample values and is separate from the send queue.
4. Select the active trial. Advance seven days to simulate the expiry reminder, then advance three more days. Expiry requires an operator check. Extend the end after a verified change or confirm expiry only once TradingView access has ended and there is no replacement.
5. Try the review-only payment, overdue annual grant and failed delivery. The counters can overlap. Waiting orders and current access can also need attention. Production lists 100 orders per page.

6. For older customers, use **+ Add purchase**. Enter the verified Razorpay ID, plan, payment time, email, TradingView username and subscription ID if applicable. Save, verify the existing grant and enter the original time. Saving alone creates no receipt. For an active order, use **Resend setup guide**. Duplicate or unresolved sends are blocked and the guide can be sent again 15 minutes after provider acceptance. No new access period is created.
7. Use the guide preview on the order to check the actual username, plan and dates. The general Emails tab uses a fictional name. You can see the setup instructions and request help via a private link.

## Before processing live payments

| Evidence checked | Remaining decision or verification |
| --- | --- |
| The inspected database showed no dedicated Gold Pulse buyer ledger or recorded captured/charged events proving a sale. Razorpay's weekly overview showed ₹99 online earnings. Transaction detail required a new merchant terms decision. | The owner must review Razorpay's terms. Reconcile the actual payment ID, source, captured amount, email, grant, refund, existing messages and any manual provision before outreach. No historical order was invented or imported. Do not assume the amount identifies a product. |
| The local FAQ and policy now refer to seven calendar days for monthly and yearly access and refer trial requests to support for review. | Approve the trial rule and confirm the seller, grievance, dispute and cancellation details before publishing the revised text. No automatic trial refund approval or rejection. |
| Checkout and manual activation are separate. | Verify the current private script name, username field, paid period, activation time and end on an owner-controlled TradingView account. Verify the hosted checkout payloads, receipt settings, current webhook subscriptions, and a monitored reply mailbox. |
| New service messages use RedWick branding and support@proplogai.com. | Test actual logo loading, links with fragments, sender identity, mobile layout, spam placement and replies. Disable link rewriting for private access URLs. A provider acceptance ID alone does not establish delivery. |

## Payment verification and access

- Start with `REDWICK_ACCESS_ENABLED` and `REDWICK_SERVICE_MAIL_ENABLED` unset. Keep `REDWICK_LAUNCH_ENABLED` off. No new Supabase project, sender or paid tool is needed.
- After separate release approval, apply `supabase/migrations/20270102_redwick_access.sql` following the existing RedWick migrations. Confirm service role access, RLS and the existing single-use cron ticket. Do not run a second scheduler. Deploy with both new switches off.
- Exercise signed fixtures in an isolated environment. Compare the hosted product to the merchant's actual [Payment Link events](https://razorpay.com/docs/webhooks/payment-links/) and [subscription events](https://razorpay.com/docs/webhooks/subscriptions/). The shared webhook verifies the raw signature first. Standard payment-link matching requires the exact `REDWICK_TRIAL_LINK_ID`, an identical order ID, full payment and exact INR amount. For the Gold Pulse hosted page, match explicit page IDs first. If the signed event lacks the page ID, fetch both the payment and its linked order from Razorpay. Require full INR capture, a paid order with no amount due, no refunds or other product references, and matching buyer details. For the single configured hosted page without an explicit ID in either response, require the exact email, phone and TradingView username order fields plus a matching payment username and email. This is a form match, not a unique provider page ID. Keep this field combination exclusive to the ₹99 trial. Before reusing it for any other checkout switch to distinct server-created orders. Ambiguous transactions stay in review. Use Check Razorpay record for a read-only comparison. Verify purchase can record the email and optional username together. A transient lookup failure requests webhook retries for up to 30 minutes. Only an untouched review can be promoted. No blanket replays. Keep credentials out of client configuration.
- Verify payment.captured, order.paid, payment_link.paid where applicable, subscription.charged and refund.processed delivery. Only the first matching subscription charge starts setup. P3 renewal, cancellation and refund correspondence is outside this release. Subscription confirmation applies to the first captured charge only. A processed refund pauses service messages pending human reconciliation. Do not revoke access on a partial refund automatically.
- With verified records and release approval, enable only `REDWICK_ACCESS_ENABLED=true` in production first. Inspect /admin/redwick. The previous orders URL redirects there. All changes require an authorized admin or a scoped buyer token. The buyer link expires after 30 days from activation or initial capture while pending. Buyer links allow two username submissions before activation and up to eight changes in total. The client removes the fragment and submits the token in a same-origin POST. The API never returns the purchase email or payment ID.
- Owner queue checks are manual. Resolve delivery and overdue items first. Verify context and payment before supplying missing details. Escalation appears in the queue after 24 hours. Grant access manually, verify the TradingView expiry, then record the actual grant time in IST. The activation target counts 48 weekday hours in India, excluding weekends. Holidays are not modeled. Hold unresolved cases for support. Held cases need manual reconciliation and do not automatically restart.
- Reconcile confirmed historic buyers separately, including prior receipts and actual grants. A webhook replay can generate a fresh message. Do not bulk replay old events. Check for cross-plan conflicts, stale orders or prior fulfilment before enabling any sends.

## Messages and delivery checks

| Trigger | Message | Stop rule |
| --- | --- | --- |
| Verified trial purchase | Trial payment received | Combine with missing username or immediate activation when possible |
| First captured monthly or yearly charge | Subscription confirmed with renewal terms | Combine with username request or immediate activation where possible. Omit unverified dates. |
| Verified active customer requests help finding the indicator | Resend setup guide | Confirm access first. Never change the trial clock. |
| Username absent | Username needed | Stop on correction |
| Still missing one day after first message | Username reminder | One reminder, then support |
| Still pending at the weekday target | Activation delayed | Skip after grant or hold |
| TradingView grant confirmed | Access ready | Include actual start, known end or next billing date and setup steps |
| 24 hours later | Setup check | Skip after confirmation, help or expiry |
| Buyer asks for help | Support request | Record reason and acknowledge once |
| 72 hours before actual trial end | Expiry reminder | Recompute after extension, suppress after conversion or hold |
| Operator verifies end and no replacement | Trial ended | Never infer removal from the clock alone |

Every message is service-only. The system reuses the Resend transport, existing budget and global suppression ledger. No journal account or marketing permission is created. Delivery claims use a version check per order. Expired leases, transport uncertainty and missing provider IDs go to manual review. Explicit temporary rejections retry with the same key. Confirm the provider log and contact the buyer through a verified alternative before marking a delivery resolved. Suppressions stay intact.

Enable `REDWICK_SERVICE_MAIL_ENABLED=true` only after all pending recipients have been reviewed, the ledger is enabled, and owner-controlled tests pass. This switch releases all eligible orders. Check the first cycle, verify the provider ID and actual inbox, then compare queue and access status. To pause sending, turn off that switch while keeping intake available. Already-submitted emails cannot be recalled. Hold disputed grants, check for in-flight sends and reconcile provider state before resuming.

## Proposed next messages · Not enabled

| Priority | Event and timing | Customer action and checks |
| --- | --- | --- |
| 1 | Upcoming paid renewal, 3 days before monthly or 7 before yearly billing | Show amount, verified next charge and cancellation path. Skip if cancelled, on the final cycle or covered by a provider reminder. |
| 1 | Captured renewal, once per payment ID | Show receipt, current paid period and next charge if known. Reconcile the TradingView grant without repeating onboarding. |
| 1 | Payment failed or halted | Send a verified payment recovery link if one is available. Follow up once after 48 hours only while unresolved. Never infer immediate access loss. |
| 2 | Cancellation confirmed | Confirm when billing stops and how long access continues. Handle final scheduled charges separately. |
| 2 | Paid access ending and ended | Warn three days before a confirmed non-renewing end. Confirm the actual loss of access separately after checking for replacements. |
| 2 | Refund requested, processed or failed | Acknowledge the request and report verified amount and outcome. Check partial refunds manually. |
| 3 | Material indicator update or interruption | Notify affected customers only when there is a setup change, service issue or required action. |

Before enabling each, verify actual Razorpay payloads and suppression rules with controlled fixtures. Keep promotions and prospect sequences outside this customer workflow.

## Reproduce locally

Use the project dependencies and Node. Run `node scripts/preview-redwick-access.cjs` for the offline review. Run the RedWick tests with optional PGlite available for both CommonJS and ES imports. Run the Next.js build with dummy public Supabase values and no production keys. This review used an isolated source copy based on d855f9f and an in-memory database. External provider delivery, paid checkouts, production cron, TradingView access and a hosted migration were not exercised.
