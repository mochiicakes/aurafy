# Backend plan

Status: **planned, not built.** The app runs with no backend today. This document says what a backend is for, how to build it, and what it must never store. Not legal advice: have a lawyer review the privacy text and consent wording before launch.

## 1. What needs a server

| Feature | Why it cannot be client-only | Status |
| --- | --- | --- |
| Reading counter ("Aura no.") | A shared number needs one place that counts | **Deployed** at `https://aura-fy-api.aura-fy.workers.dev` (D1, tables created). Closed until `ALLOWED_ORIGINS` is set; app not wired yet |
| Email the reading | Sending needs a secret key and a verified sender domain | Client stub only |
| Unsubscribe and bounce handling | Legal duty once you email people | Not built |
| Anonymous aura statistics (optional) | Counts per aura type | Not built |

**Never sent to the server:** the photo, the quiz answers, the nickname (unless the person asks for email, see below), IP addresses stored in the database.

## 2. Recommended stack

- **Cloudflare Workers** for the API and **D1** (SQLite) for data. It matches the single-file static front end, needs no servers, and has a free tier.
- **Cloudflare Turnstile** on the email form (bot check without tracking).
- **Cloudflare rate-limiting rules** at the edge for `/v1/*`.
- **Email provider**: choose one of Resend, Postmark or Amazon SES. Needs a verified sending domain (SPF, DKIM, DMARC). The provider choice is open.
- **Optional:** Cloudflare Queues to send email outside the request.

Why D1 and not the existing Durable Object counter: `UPDATE counters SET value = value + 1 WHERE name = 'readings' RETURNING value` is a single atomic statement in SQLite, so two people can never get the same number, and one database holds everything. This was tested in SQLite (`backend/schema.sql`). The old Durable Object Worker (`counter/`) has been removed.

## 3. Schema

See `backend/schema.sql` (tested in SQLite 3.53: creates cleanly, counter increments atomically, constraints reject bad rows, deleting a subscriber removes their readings and jobs).

| Table | Purpose | Personal data |
| --- | --- | --- |
| `counters` | One row, `readings`, the global count | None |
| `subscribers` | Email, optional nickname, status, consent time and wording version, token hash | Email, nickname |
| `readings` | Aura key, six colours, pattern number, serial, linked to a subscriber | Linked to an email, so personal |
| `email_jobs` | Queue and log of emails (confirm, reading) | Linked to an email |
| `suppression` | SHA-256 of addresses that must not be emailed again | Hash only |
| `consent_events` | Append-only record: requested, confirmed, unsubscribed, erased | Hash only |
| `aura_daily` | Count per day per aura key | None |

Design choices:
- The one-time tokens are random 32 bytes. Only their SHA-256 is stored.
- Email is stored lower-case with a unique constraint; a separate hash is kept so a suppression entry survives deleting the person.
- A reading stores only what is needed to rebuild the email: aura key, six colours, pattern. No quiz answers, no photo.
- `ON DELETE CASCADE` means erasing a subscriber removes their readings and jobs.

## 4. API (version 1)

All JSON over HTTPS. CORS allows only the site's origin.

| Method and path | Body | Result |
| --- | --- | --- |
| `POST /v1/counter` | none | `200 {"n": 42}`. Increments and returns the number. Optional body `{"auraKey": "HP-out-img"}` also adds to `aura_daily` |
| `POST /v1/subscribe` | `{email, nickname?, aura:{key, colours[6], pattern, serial?}, consentVersion, turnstileToken}` | `202 {"status":"pending"}`. Creates or refreshes a pending subscriber, sends a confirmation email. Always answers the same way so it does not reveal whether an address is already known |
| `GET /v1/confirm?token=` | | Marks confirmed, queues the reading email, redirects to a "thanks" page |
| `POST /v1/unsubscribe` and `GET /v1/unsubscribe?token=` | token | Sets `unsubscribed`, writes `suppression`, logs a consent event. Must also work as an email "one-click" unsubscribe (RFC 8058) |
| `POST /v1/webhooks/email` | provider event | Marks `bounced` or `complained` and suppresses. Verify the provider's signature |
| `DELETE /v1/me?token=` | | Erasure on request: delete the subscriber, add `erasure_request` to `suppression`, log the event |

Validation: email format and length, nickname 18 characters, `aura.key` must match one of the 16 keys, `colours` six hex values, `consentVersion` must be a known version. Reject everything else with 400.

## 5. Flow for emailing a reading (double opt-in)

1. Person ticks the consent box and submits. The client posts to `/v1/subscribe`.
2. Server stores a `pending` subscriber and a `readings` row, queues a `confirm` email.
3. Person clicks the link. Server sets `confirmed`, queues the `reading` email.
4. Worker or queue consumer sends the email through the provider, records `provider_message_id`.
5. Every email has an unsubscribe link and the one-click header.
6. A daily job deletes `pending` subscribers older than 7 days.

The reading email is text plus a CSS gradient built from the six colours. **The photo is not uploaded or attached.** If the owner wants the framed aura image in the email, the browser would have to upload a rendered JPEG, which changes the privacy promise ("your photo stays on your phone"); that needs object storage with a short retention and new consent wording. Decide before building.

## 6. Security checklist

- Secrets (provider key, token signing key, Turnstile secret) only as Worker secrets, never in the repo or client.
- Validate and normalise every input; parameterised queries only.
- Turnstile on `/v1/subscribe`; edge rate limit per IP on all routes; cap on pending rows per hour.
- Do not log email addresses. Log request ids and status codes.
- Same response for new and known addresses (no account enumeration).
- Confirm and unsubscribe tokens: random, hashed at rest, expire (confirm: 48 hours).
- Security headers on the page: a Content Security Policy that allows only the app's own script and the one API origin.
- Backups: D1 time travel; test a restore once.

## 7. Privacy and legal items to settle

- Privacy page: what is stored (email, optional nickname, aura key and colours), why, how long, how to delete.
- Retention: pending 7 days; unconfirmed never kept longer; confirmed until unsubscribe; suppression hash kept indefinitely so an opt-out is honoured.
- Consent wording versions (`consent_text_version`) so you can show what each person agreed to.
- Local rules (GDPR, CAN-SPAM, and others) depend on where the audience is. Ask a lawyer.
- The counter reveals visitor IPs to Cloudflare as any host does. The code does not read or keep them.

## 8. Build order

1. ~~D1 database; `/v1/counter`; remove the old Durable Object Worker.~~ Done (`backend/`). Deployed 2026-12-12. Remaining: `ALLOWED_ORIGINS`, set `counterUrl`.
2. Domain, email provider, SPF/DKIM/DMARC.
3. `/v1/subscribe`, `/v1/confirm`, `/v1/unsubscribe`, provider webhook, templates.
4. Turnstile and rate limits.
5. Privacy page and consent text; wire the app's email step (`sendReading` in `App.tsx`) to `/v1/subscribe`.
6. Load test the counter; test unsubscribe from a real mail client; restore a backup.

## 9. Front-end changes needed

- `sendReading` posts to `/v1/subscribe` and shows "check your inbox" (the app currently says "Prototype: nothing is sent yet").
- Add the Turnstile widget to the email step.
- Update the email note and consent text to the final wording and bump `consentVersion`.
- Add the privacy page link to About.

## 10. Costs and limits (check current pricing)

Workers, D1 and Turnstile have free tiers that fit a small launch. Email providers charge per message above a free allowance. Confirm current limits before planning volume.
