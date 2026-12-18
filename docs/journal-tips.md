# Personal journal tips

This is a separate, off-by-default account preference. The newsletter, requested Monday review, trial reminder and essential account messages retain their own settings. Kit receives no activity data. The in-app prompts need no newsletter subscription.

## Requested journal exercises

The dashboard is the onboarding entry point for both email and Google registrations. The journal onboarding migration records its launch time once. From that point, new accounts get dismissible in-app prompts by default. A browser-local visit timestamp supports the return prompt even without email permission. The Profile switch controls dashboard prompts independently of email.

The first verified dashboard visit offers all six email reminders for the active or sole primary account. A single affirmative choice records the six selections and the local time zone. “Maybe later” dismisses the invitation across devices. Neither action changes the newsletter. After a choice, use Settings to manage the exercises. Existing accounts, prior reminder preferences and blocked addresses are excluded from the invitation.

Apply the requested journal reminders migration after the original journal tips migration. It leaves every selection empty. In Settings, readers must choose individual exercises for a verified account. The worker checks the selection before reserving a slot and again before submission. Turning off reminders clears the selection. A newsletter opt-in never enables this service.

Set `JOURNAL_REMINDERS_ENABLED=true`, `JOURNAL_TIPS_ENABLED=true`, `JOURNAL_TIPS_AUDIENCE=opted-in` and `EMAIL_LEDGER_ENABLED=true`. Keep `JOURNAL_TIPS_SEND_ENABLED=false`. Conflicting delivery switches disable both paths. To stop reminders, turn off `JOURNAL_REMINDERS_ENABLED` and deploy. Leave unsubscribe available.

The six exercises are self-contained. They include no upsell, product link or request to return. The five-entry exercise is a manual review, independent of access to Coach. Only the original campaign templates use the marketing delivery settings below. Never transfer reminder selections to that audience.

## Original campaign release

1. Review the app changes and existing schema on the intended environment. The project owner applies `supabase/migrations/20261216_journal_tips.sql` after the earlier delivery, trial, marketing and refund migrations. The migration replaces the existing budget function to include journal tips in the optional allowance. Compare its current definition for drift first. No existing account is enrolled. No new scheduled job is created.
2. Enable `JOURNAL_TIPS_ENABLED=true` only where the migration is installed. Leave `JOURNAL_TIPS_SEND_ENABLED` off. Test with a verified account in Settings → Profile → Personal journal tips. Verify a single active account or one unarchived primary account, a valid time zone and a distinct unsubscribe revision. Confirm no tracking row is created by merely visiting. Disable clears activity timestamps and manual IDs. Pause suspends recording and sending for 30 days.
3. Before a controlled delivery, verify the approved mailing address, monitored replies and current production Resend configuration. Require `EMAIL_LEDGER_ENABLED=true`, `MARKETING_POSTAL_ADDRESS`, `JOURNAL_TIPS_AUDIENCE=pilot` and one authorized `EMAIL_TEST_RECIPIENT`. The pilot still requires opt-in, an eligible event and local delivery time. Enable `JOURNAL_TIPS_SEND_ENABLED=true` only for an approved test. The existing authenticated email tick checks up to three accounts per idle batch in production. No test bypass or public trigger is provided.
4. Verify one delivery in the inbox and ledger. Test plain text, address, support replies, an authenticated return, a completed note and POST opt-out. GET must only display the confirmation page. Inspect reserved or review records after any uncertain submission. Never replay automatically. A reservation consumes the frequency allowance even when an attempt fails.
5. Roll out only after sign-off by changing the audience to `opted-in`. Stop delivery by turning off the send switch first. Leave one-click opt-out available. No automatic provider configuration, subscription change or paid service is required by this patch.

## Decisions

| Evidence | Action |
| --- | --- |
| First week with no entries | Show a dismissible prompt to log an already completed trade. |
| Account age 2–4 days with no trade and at least a day of consent | Offer one small starting step. |
| One manually saved trade, no note or lesson, 24–72 hours later | Ask what prompted the entry. Cancel on completion. |
| First saved note | Show the reflection on the next dashboard visit within 24 hours. |
| Five recent manual records, eligible, no previous Coach report | Offer a review after at least 12 hours. No report runs automatically. |
| A requested weekly review | Existing Monday summary only. |
| Three days away with frequent reminders selected and a missing note | Give a small restart prompt. |
| Seven days away for frequent users or nine for weekly users | Offer help once per absence. Never-started accounts get setup help instead after seven days. |
| Two weeks away | Remain silent until the user returns. |
| Authenticated return | Reset the inactivity window. A return after three days can display a welcome on the dashboard. |
| Days 30–44 | If two qualifying entries in the same account are at least 14 days apart, reveal excerpts on request in the dashboard only. |

Only direct in-app trade saves after enrollment populate the five-ID rolling list. Historical imports and restores alone do not qualify. A deleted tracked trade pauses activity-based tips until enough new entries replace it. Initial and Coach reminders expire during the first month. A brief welcome can also appear after a pause.

Delivery is limited to 09:00–12:00 local time, at least 72 hours apart, with at most two reservations in seven days or one for newsletter subscribers. Newsletter dates in Kit are external. Check timing manually before each broadcast. Skip subscribers around the initial newsletter welcome, weekly review days, nearby trial reminders, unresolved support tickets, changed addresses, unavailable accounts and suppressions. No new calendar or private analytics provider is used.

## Tests

Run `node --test tests/journal-tips*.test.mjs` and `node tests/journal-tips-db.cjs` with the existing PGlite test dependency available. The database test creates its own disposable schema. Run `node scripts/email-preview.mjs` to review six journal tips alongside the other messages. All preview data is fictional.
