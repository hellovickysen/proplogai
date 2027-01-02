# Gold Pulse TradingView access

## Local review

Run `node scripts/preview-redwick-access.cjs` with the project dependencies installed. Open the generated Gold-Pulse.html. The preview bundles the order console, fictional records and a memory-only provider. It has no network permission for fetch, email or API writes. The external profile and script links open TradingView in separate tabs. Never grant access to a demo username.

- Select ChartRiver. Check the projected expiry, then set the actual grant time to update the date. The ten days run from activation. In the live manual flow, open Gold Pulse, choose **Manage access**, verify the account, set the expiry, and confirm the grant back in the order.
- Select **Simulate API grant** to grant at the demo clock time. Advance seven days for the three-day reminder and three more for the expiry check. Reset to restore all samples.
- Select PriceLine, simulate a grant, then a renewal or a refund. Refund simulation assumes an already verified full refund and no competing access. This previews the provider operation only.
- For new subscription orders the manual helper reads Razorpay’s [current billing period](https://razorpay.com/docs/webhooks/subscriptions) from the first captured charge. It does not infer coverage from a scheduled charge. A missing period produces an estimate for the operator to verify. Check for later renewals in Razorpay before any removal.

## Integration boundary

The server adapter follows the [TradingView Access API](https://www.tradingview.com/support/solutions/43000800300-manage-access-to-your-invite-only-scripts-with-the-api/) for the fixed Gold Pulse script. It defaults to disabled. The client requires the production runtime, existing order feature, explicit REDWICK_TV_ACCESS_ENABLED=true and a server-only REDWICK_TV_API_KEY. Leave both new settings unset. No key belongs in a NEXT_PUBLIC variable, preview bundle, log or repository.

The adapter and reconciliation function are prepared for a later worker. No live webhook, admin action or scheduler invokes them in this release. Flipping the flag alone will not activate automation. A verified grant returns a proposed order containing the setup guide. No email is sent by the adapter. Time-limited grants expire on TradingView itself.

## Before enabling in phase 3

- Verify API availability on the owning account and test on an authorized secondary account. Confirm the returned expiry to the required precision. Never use browser cookies. Confirm seat capacity and key rotation.
- Persist signed renewal charges and reconcile full versus partial refunds. Today the payment flow handles first charges and places reported refunds on hold. Never treat a hold or cancellation as authority to revoke.
- Serialize work per script and normalized username. Load fresh unambiguous payment, verified username, version and all overlapping entitlements. Require an explicit no-conflict result. Do not let the browser supply job evidence. Resolve ambiguous purchases and account changes manually.
- Persist a stable grant intent and expiration before writing. On timeout, re-read access before retrying. Route stale orders, invalid names, unknown responses and conflicts to admin review. Respect rate limits and report failed tasks. Never overwrite unrelated access.
- Use versioned saves after read-back. Reconcile concurrent changes and replacements before notifying. Extend and expire subscription state independently of trial-only reminders. Confirm natural expiry and reconcile refunds before changing the corresponding order. Keep manual fallback and monitor the existing alert queue.
