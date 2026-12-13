# Account welcome

Apply `20261217_account_welcome.sql` before deploying the worker. Set `ACCOUNT_WELCOME_FROM` to the UTC launch timestamp in production. Keep the service queue and mail ledger enabled. Removing the timestamp stops new enqueues. Existing jobs stay in the service queue.

Google sign-in and email confirmation queue one welcome per new, verified trading account. The signed-in dashboard retries during the first 24 hours after verification. The account must have been created on or after launch. The key `account-welcome/<user UUID>` is permanent. Retain it if clearing old outbox payloads.

The worker rechecks the current address and account, renders the greeting and submits under the same key. No name, address or rendered content is stored in the payload. A successful submission is recorded as accepted. Match its provider ID to the delivery event to check delivery. Never replay an uncertain attempt with another key.

This email explains account setup. It does not change newsletter, weekly review or personal reminder preferences.
