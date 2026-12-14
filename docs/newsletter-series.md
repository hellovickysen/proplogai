# Weekly Trading Insights
## One trade, four weeks

Give every confirmed subscriber one exercise they can finish in two minutes, in any journal. Use PropLogAI branding. Keep the weekly cadence promised on the signup page. The exercise must work without a login, paid plan or link click.

The confirmation page and immediate welcome link to the printable [journal checklist](https://proplogai.com/newsletter/checklist). The four private Kit drafts replace the ordinary weekly issue during onboarding. An operator reviews the recipient filters and releases each issue.

| Earliest day | Subject | Reader leaves with |
| --- | --- | --- |
| 0 | Welcome to PropLogAI. Start with one trade. | A short record of intention, action and turning point |
| 7 | Would you still give that trade an A if it lost? | A grade given before seeing the outcome |
| 14 | What happened ten seconds before you clicked? | An early cue for rushing or hesitation |
| 21 | Could someone else check your rule? | A yes-or-no question they can verify |
| 28 | Which decision deserves another week? | One habit to check in the next session |

### Sending workflow

1. Keep PropLogAI’s double opt-in and single Resend welcome. Day zero starts at confirmed consent. Do not send a second Kit welcome. A missed welcome needs a delivery check before continuing.
2. Use Kit broadcasts and saved segments. [Kit’s plan comparison](https://kit.com/pricing) lists tags, segments and broadcasts on Free. This plan needs no paid scoring or automation. Keep the four drafts unpublished. Adapt the existing first issue for day 7 so nobody receives it twice.
3. Before each weekly batch, refresh consent. Require an active subscriber, current **PropLogAI / Weekly Trading Insights** tag, current local insights consent and no suppression. Exclude test addresses from real sends. If sync is stale, pause. A tool code, payment or account signup never enrolls someone.
4. Put new confirmed contacts in a dated weekly cohort. On the first batch at least seven days after welcome, send week one. Each week target only the cohort due for its next issue. Use the previous issue’s recipient report to exclude duplicates. Maintain a local record of each opaque ID, issue, broadcast ID and sent time. Never send two issues within seven days. If a week is missed, shift the schedule forward.
5. Exclude onboarding cohorts from the general broadcast. After the fourth exercise wait at least seven days to join regular issues. Replace a weekly issue with a relevant variation when useful. Never add a second send for high engagement. Keep subscriber replies and private journal reviews separate from marketing.
6. Use the approved sender details, a valid provider footer and working unsubscribe on every broadcast. Verify these on a single authorized test inbox, including opt-out propagation back to PropLogAI. Confirm any existing provider-supplied mailing address meets the account’s requirements before use. Do not invent one. Do not send until the campaign is approved.

### Engagement rules

Apply the first matching row on a rolling 28-day window within the current consent period. Recompute weekly. Keep these labels distinct from app activity, plan type, and consent. A quiet reader may finish every prompt without clicking.

| Segment | Evidence | Next action |
| --- | --- | --- |
| Excluded | Inactive, unsubscribed, suppressed or missing valid confirmation or insights consent | No marketing. Never resubscribe from this report. |
| Unmeasured | Missing or incomplete reports | Check the data. Do not infer inactivity. |
| Highly engaged | One genuine reply or qualifying clicks in at least two distinct issues | Offer a deeper example in their next scheduled issue. Ask which exercise they used. |
| Engaged | Qualifying content click in one issue | Use that interest in the next regular issue. |
| New | Under seven days since confirmation and no qualifying action | Welcome only. |
| Observing | Fewer than four distinct delivered issues and no qualifying action | Continue the normal sequence. |
| Quiet | Four or more delivered issues and no qualifying action | Use one short, self-contained preference check in the next weekly slot. If there is no response after seven days, pause optional follow-ups for 28 days and review. Keep their consent record unchanged. |

A qualifying click goes to the main exercise guide. Count a maximum of one per issue. Ignore opens, scanners, footer links, unsubscribes, transactional links and auto-replies. Use a genuine reply only after manual review. Screen same-second clicks across every link and other suspicious bursts before marking clicks reviewed. [Kit describes automatic opens and clicks](https://help.kit.com/en/articles/3643376-why-are-my-emails-being-automatically-opened-or-clicked).

Use [Kit’s per-link report](https://help.kit.com/en/articles/2502503-the-kit-broadcasts-dashboard) to review the audience for each guide. Only count confirmed deliveries. If only sends are known, flag the report incomplete. A clicked guide may suggest an interest such as journaling, emotions, rules or review. Never infer permission to send offers or other topics. Use saved segments or an offline list of IDs. If using tags, keep them outside the existing topic namespace and exclude anyone missing the current insights tag. Do not let additional tags keep a withdrawn address eligible.

**Quiet-reader draft**

Subject — Which exercise should I send next?

Pick the last trade you remember clearly. Finish this line in your journal. “I almost changed my plan when ___.”

Would you like another prompt about entries, emotions or weekly reviews? Reply with one word. You can also use the unsubscribe link below whenever you like.

Varun · PropLogAI

**Weekly review**

Report confirmed joins, distinct delivered readers, unique screened guide clickers, human replies, opt-outs, complaints and bounces by issue. Show counts with denominators. Compare readers who engaged with two different issues against readers with four confirmed deliveries. Treat tiny cohorts as anecdotes. Investigate delivery gaps and complaints before expanding.

### Local report

Run `node scripts/newsletter-segments.mjs` with a JSON array on standard input. The script prints opaque IDs and segment names only. It never contacts a provider, moves contacts, or sends email. Keep real inputs outside version control. Supply a current consent snapshot and set reportingComplete to true only after reconciliation. The example uses illustrative dates. Replace them with the actual UTC timestamps.

```json
[{
  "id": "sample-01",
  "confirmedAt": "2026-12-01T10:00:00Z",
  "active": true, "suppressed": false, "topics": ["insights"],
  "reportingComplete": true,
  "events": [
    {"channel":"insights","issue":"w1","kind":"delivered","at":"2026-12-08T10:00:00Z"},
    {"channel":"insights","issue":"w1","kind":"content_click","reviewed":true,"at":"2026-12-08T10:25:00Z"}
  ]
}]
```

Use kind `reply` with reviewed true for a human reply to that issue. Pauses and cooldowns are separate scheduling decisions. The report cannot grant permission or trigger sends.

### Template deployment

Generate the app preview and provider files with `node scripts/email-preview.mjs`. The optional first argument is the output folder and the second is a local PNG logo for offline previews. The default folder is out/email. The preview uses fictional data, disabled links and a sample code. The actual Supabase HTML files in the supabase subfolder retain their provider variables.

No settings change occurs when generating files. Before applying the [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates), compare each live template with its matching file and preserve the actual callback, OTP or custom token-hash flow. Only replace the design of active templates. Keep disabled notices disabled. Verify signup, recovery, change of email and one-use links on an authorized test account. Do not paste the preview HTML into Supabase. Check the app sender, reply address, plain text, mobile display and opt-out links in real mail clients before rollout.
