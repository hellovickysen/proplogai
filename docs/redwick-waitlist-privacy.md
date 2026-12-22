# RedWick waitlist privacy operations

Operator: Priyabrata Sen. Privacy and support requests go to support@proplogai.com.

- Review the waitlist and retained suppression records at least every 12 months. Retain active registrations while the subscriber requests the communications. Keep launch-only and RedWick update scopes separate. The admin export for RedWick updates includes only active `updates_v1` registrations.
- For a request, confirm the person controls the registered email address. Record the date and scope of the request in the private support correspondence. Respond within applicable deadlines, aiming for 30 days.
- For an unsubscribe, use the existing unsubscribe mechanism. For a verified erasure request, stop further mail first and have the database owner run `select public.erase_redwick_waitlist('verified-email@example.invalid');` using the actual verified address. This removes the identifiable waitlist row and records only a restricted suppression hash. Do not run it for any other subscriber or without a verified request.
- Check any prior exports, Resend provider records and associated support correspondence, and remove or restrict them as appropriate. Review backup retention and any mandatory records individually. Reply once the request is resolved.
- If a previously erased person requests renewed access, verify fresh consent before the owner removes their specific suppression hash and allows a new signup.
- Analytics are opt-in on the RedWick pages. GA4 uses a 180-day browser cookie setting, with advertising storage, Google signals and ad personalisation disabled. Review GA4 property retention settings, provider access and the tracking inventory annually and after material changes. Do not export personal data to analytics.
- Before paid access opens, complete the seller and checkout disclosures, refund process and relevant regulatory review. Keep free-waitlist communications within the recorded consent scope.
