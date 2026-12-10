# Weekly Trading Insights welcome

Apply 20261210_marketing_welcome.sql after the marketing migration. Enable MARKETING_WELCOME_ENABLED=true only in production with signup, Resend and signed webhooks configured. Disable it and redeploy to pause. Unsubscribe stays available independently.

A successful footer confirmation or a verified settings opt-in can issue one subscription receipt per contact. No existing list is imported. The original welcome campaign draft is reference copy only. Do not schedule it alongside the automatic receipt. The weekly newsletter stays a separate manual campaign.

The receipt uses the same Resend account as confirmation. At most 20 welcome claims per UTC day, plus the separate 20 confirmation limit. Other transactional traffic shares provider limits. Overflow skips the welcome. No backlog or paid upgrade is created.

Review marketing_welcomes by state. Submitted means Resend accepted the request. A transient failure gets one inline retry with identical content and idempotency key. Check review rows and claims older than five minutes in Resend before any manual retry. Never requeue automatically after an ambiguous submission. The unsubscribe POST removes only insights and preserves other topics. GET does not change consent.

Run node --test tests/marketing*.test.mjs and node tests/marketing-welcome-db.cjs with @electric-sql/pglite available for disposable database checks.
