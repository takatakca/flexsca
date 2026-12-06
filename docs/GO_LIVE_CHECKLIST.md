# FLEXS go-live checklist (owner)

State on 2026-11-21: **the website is online at https://flexs.ca** and passes the live check. The request wizard works end to end on the live site. The items below are settings only the owner can make. Each takes a few minutes. Never paste a key in a chat or a document: put it straight into the page named here.

Supabase project: **ALKAO** (`ysghtkallwuoodwqgkjm`). Function secrets live under **Edge Functions › Secrets**.

## 1. Credit payments

The live FLEXS endpoint is `https://ysghtkallwuoodwqgkjm.supabase.co/functions/v1/stripe-webhook`. On December 5 it rejected a request without a Stripe signature (HTTP 400). In the FLEXS live Stripe account, verify the existing endpoint is enabled for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded` and `charge.dispute.created`. Reading endpoint settings is sufficient for this check.

1. Run the signed offline Stripe fixtures and the database tests. Verify the release migrations and service-role permissions in production.
2. After an independent customer sale, run `scripts/first-credit-receipt.sql` in psql with the existing live receipt's `checkout_session`, `payment_intent`, `amount_cents`, `currency` and purchased `credits`. Keep all identifiers private. The release requires no operator purchase or subscription.

## 2. Sign-up email

The owner's inbox received a FLEXS sign-in link. The SMTP configuration and sender instructions are in `docs/auth-emails/README.md`, section 7.

## 2b. Notification emails (new request, quote, updates)

Background email delivery is active. The scheduler runs every five minutes. The reminder delivered on November 30 was found in the owner's inbox. FLEXS uses its existing SMTP account for the notification worker, configured separately from the sign-in mailer.

Supabase › Edge Functions › Secrets:

| Name | Value |
| --- | --- |
| `SMTP_HOST` | the mail server, for example `mail.flexs.ca` |
| `SMTP_USER` | usually `no-reply@flexs.ca` |
| `SMTP_PASSWORD` | its password |
| `SMTP_PORT` | optional; `465` by default. **Not 587 or 25**: Supabase functions cannot reach those two ports. Use 465, or 2525 if the mail service offers it |
| `EMAIL_FROM` | optional; `FLEXS <no-reply@flexs.ca>` by default |

The DNS records of `docs/auth-emails/README.md` (SPF, DKIM, DMARC) serve both kinds of email.

What is sent, each in French then English: confirmation to the customer when a request is posted; an alert to professionals whose listed service matches; a note to the customer when a quote arrives; a copy of each in-app notice, including a follow-up reminder when it comes due. No customer contact detail or message text is ever in an email. Each person can turn the emails off in Settings.

## 3. First administrator — prepared

`takatak.ca@gmail.com` is invited. Sign up on flexs.ca with that address and confirm it: the account becomes administrator at that first sign-in, and **Administration** shows the owner overview (revenue, credits, requests, accounts, directory, claims, tickets, calls). Nothing else to do.

## 4. Sign-up hardening — done on 2026-11-21

Minimum password length is 8 and leaked-password protection is on (both also apply to the ticketing site, which shares the sign-in system). Still open: captcha on sign-up (Cloudflare Turnstile); it needs a site key from the owner and a small code change.

## 5. Assistant and TAKATAK link (optional for launch)

- Supabase secret `ANTHROPIC_API_KEY`: turns on the drafting assistant for professionals.
- TAKATAK tokens: see `docs/DEPLOYMENT.md`.

## 5b. Calls between professionals and customers (MIMT / Twilio)

The feature is built and deployed but stays hidden until three Supabase secrets exist: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` (the MIMT line, a Canadian or US number in the form +15145550100). Once they are set, an unlocked request shows **Call through FLEXS**: the service rings the professional first, then connects the customer, who sees the FLEXS number. Only Canadian and US numbers are called, premium numbers are refused, a call lasts 30 minutes at most, nothing is recorded, and each professional is limited to 3 calls per customer per hour and 40 per day. Twilio bills each call to the account that owns the keys.

### Since 2026-11-30: calls are locked to the phone on the account

Built, tested in the database and the browser, **never run with a real phone line** (no Twilio secrets yet):

- **Phone on the account.** In Account settings each person confirms one mobile number with a code sent by text message. The number is held by one account only, can be replaced once every 7 days, and every change is logged.
- **Call through FLEXS** rings that confirmed phone only. A number can no longer be typed at call time.
- **The FLEXS line with a connection code.** Each unlocked request has a six-digit code. The professional or the customer calls the FLEXS number, enters the code, and is connected to the other side. The line accepts the call only from the phone on the professional's account or from the number the customer gave on the request. Neither side sees the other's number. Five refusals block a phone for 15 minutes. Nothing is recorded.

To switch it on, after the migration `20261201010000_account_phone_and_call_codes.sql` is applied and the functions `account-phone`, `lead-call` and `lead-call-inbound` are deployed:

1. Enter the three Twilio secrets above. The number must be able to send text messages and receive calls.
1b. In the Twilio console, set a monthly spending limit on the account. The site already caps confirmation texts (5 a day per account, 5 a day per number, 300 a day in total); the Twilio limit is the second lock.
2. In Twilio, open the number and set **A call comes in** to `https://ysghtkallwuoodwqgkjm.supabase.co/functions/v1/lead-call-inbound` (HTTP POST).
3. Test with two real phones: confirm a phone in Account settings, press **Call through FLEXS**, then call the FLEXS number from each side and enter the code. Try once from a third phone: it must be refused.

## 6. Hosting: confirm the authoritative origin (owner item O13)

**Current evidence (2026-12-06):** owner notes say Coolify serves `flexs.ca` from the root Dockerfile, but `.github/workflows/deploy-website.yml` also has configured FTPS credentials and successfully uploads the built site to the host labelled MochaHost/cPanel. The upload workflow's immediate public check returned HTTP 200, and the full Live site check 47689871244 passed. This proves the public site works after deployment; it does **not** prove whether DNS points to Coolify or the FTPS host, or whether FTPS is a mirror.

Do not delete credentials, disable either deployment path, or change DNS until Matt confirms which origin is authoritative. Record the decision in O13 and `docs/DEPLOYMENT.md`.

If Coolify is confirmed as the origin: use the root `Dockerfile`, port `80`, health path `/healthz`; `deploy/nginx.conf` provides security headers, real 404s, hidden-file blocking, caching and the business sitemap. The content security policy is also embedded in the page.

If the FTPS/Apache host is confirmed as the origin: the `deploy-website.yml` workflow copies `deploy/apache.htaccess` to `dist/.htaccess`; verify the Apache headers, real 404s, hidden-file blocking and sitemap there. Do not assume the Coolify settings apply to Apache.

`npm run check:live` and the daily GitHub Live site check validate the public domain, not the provider identity. O13 remains open until DNS/origin is independently identified and the owner chooses one source of truth.

## Decisions still open

- **French version: built.** The site opens in French for French browsers and has a language switch. The French text was written by Claude and should be read once by a French speaker, the legal pages above all: the French Terms of Use and Privacy Policy are translations of the owner's English text and have not been reviewed by a lawyer. The sign-in emails sent by Supabase are still in English (shared with the ticketing site).
- Final wording of the professionals' terms (`/terms?for=professionals`, marked as a draft).
- Apple and Google developer accounts for the store apps; a Mac for the iOS build.

## How the backend was verified without real keys

Three scripts play the whole journey on the real database inside a transaction that is always rolled back (they end with an error that carries the result; nothing is left behind). Paste one into the Supabase SQL editor to replay it.

- `scripts/live-journey-check.sql`: sign-up (profile and 20 credits), request, contact hidden until unlocked, unlock charged once, quote, call authorised, acceptance, review, emails queued.
- `scripts/live-claim-check.sql`: claiming a listing, self-approval refused, administrator approval, 30-day trial and 20 credits.
- `scripts/live-payment-check.sql`: what the Stripe webhook does: paid purchase credited once, replay ignored, wrong amounts refused, refund removes credits, dispute freezes the wallet.

Last run on 2026-11-21: every line true. What these cannot prove: that Stripe, the mail service and the phone service accept the keys. Each needs one real test after its key is entered (steps 1, 2, 2b and 5b).

## Errors on the live site

A screen that fails shows a recovery page, and the failure appears under **Administration › Errors on the site** (message, page, count; no personal data).
