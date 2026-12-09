# RedWick launch

The public route is /redwick. All prelaunch buttons focus the hero email form. Development saves one file per address under the ignored .redwick-local directory. Before deploying, apply supabase/migrations/20261209_redwick_waitlist.sql and configure NEXT_PUBLIC_SUPABASE_URL and the server-only SUPABASE_SERVICE_ROLE_KEY. Test duplicate signups. Production signups go to redwick_waitlist. No automatic email is sent. Use this list only for the requested launch updates.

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
