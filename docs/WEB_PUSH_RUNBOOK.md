# FLEXS Web Push activation runbook

**Code status:** the implementation is prepared on its own review branch. It is not deployed or active until the owner gates below are complete.

## Implemented design

- Standard browser Push API and a root-scoped service worker; no paid push provider.
- Separate per-account consent switches for new matching leads, messages/quote updates and due reminders. All default to off.
- Per-device subscriptions are visible only to the account owner. Registration accepts only official push-service HTTPS hosts (FCM, Mozilla Push and Apple Web Push), not arbitrary URLs, preventing the delivery worker from being turned into an authenticated SSRF proxy. A browser endpoint is unique to one account; a new account can bind it only through an explicit opt-in, which transfers ownership and deletes the former account's queued deliveries. The app revokes the current browser endpoint before signing out.
- The database queues one event per subscription with a uniqueness key. Push payloads contain only an event kind and one of three fixed internal paths; the service worker supplies generic French/English text. Customer names, phone numbers, email addresses, addresses, quotes, messages and attachments are never included.
- The worker re-checks event consent immediately before sending, retries temporary failures and removes expired endpoints (HTTP 404/410). The service worker uses exact own-property checks for event kinds and fixed same-origin paths. In-app inbox and email remain independent fallbacks.

## Owner-only activation steps

1. Clear O10 first: the authorized ALKAO Supabase Management PAT and the guarded deployment prerequisites in `POST_DEPLOY_PROOF_RUNBOOK.md`. Never bypass the guarded workflow or paste tokens in chat.
2. Generate one long-lived VAPID key pair locally and retain the private key only in an approved secret manager. Do not regenerate it on each release. With Node installed, a temporary local install can generate the pair without changing the project manifest: `npm install --no-save --package-lock=false web-push@4.0.0`, then `node -e "const p=require('web-push'); console.log(JSON.stringify(p.generateVAPIDKeys()))"`.
3. Add the **private** key and public key as Supabase Edge Function secrets for `push-delivery`: `VAPID_PRIVATE_KEY`, `VAPID_PUBLIC_KEY`; set `VAPID_SUBJECT` to a monitored `mailto:` contact or the FLEXS HTTPS origin. Never commit either key.
4. Add only the **public** key as a GitHub repository or organization Actions variable named `VITE_WEB_PUSH_PUBLIC_KEY`. The website workflow exposes this variable to Vite; it is public configuration, not a secret. Do not store the private key in GitHub variables.
5. After reviewing and merging the code PR, run the guarded backend deployment only when O10 is green. Verify migration `20261210010000`, function `push-delivery` ACTIVE, and that missing/invalid VAPID settings return `push_not_configured` without claiming queue rows.
6. Check the target database for pg_net, pg_cron and the flexs-push-retries job. The worker URL starts NULL. After checking project identity and ownership, configure push_settings.function_url to the deployed HTTPS endpoint of this same project with the /functions/v1/push-delivery path. Never copy a worker secret between projects. A Docker build also needs the public VITE_WEB_PUSH_PUBLIC_KEY build argument. Supported destinations are the validated FCM, Mozilla and Apple endpoints. Keep other providers disabled until the provider domains and delivery paths have tests.
7. On a real HTTPS browser/device, sign in as a dedicated owner-controlled test professional, set that account's email preference off, explicitly enable push on the device, opt in to each event type separately, create one synthetic generic notification for the test account and verify receipt/open navigation. Switch the event preference off and confirm no further delivery; remove the device subscription and confirm the queue rows cascade away. Do not use a real customer's account or details.
8. Verify logout on a shared device, including network failures. Repeat on supported target browsers. Native Capacitor push is a separate O7 release gate and is not implemented by this Web Push path.

## Delivery semantics and safety

Delivery is at-least-once if the push service accepts a message but the worker cannot acknowledge it; a stable push topic helps collapse duplicates. The worker checks the latest account preference immediately before delivery. A send already in flight cannot be recalled. A malformed VAPID public key is rejected with a fixed configuration error before a browser subscription is created; a malformed/missing server VAPID pair must fail before the worker claims queue rows. Do not mark A8/O12 complete until real-device opt-in, delivery, opt-out and revocation evidence is recorded in `WORKLOG.md`.


## CI correction log

- 2026-12-10: the first PR CI run failed at TypeScript checking because the generated RPC type was duplicated. The duplicate declaration was removed; the next CI run must be green before A8 code can be called CI-complete.

- Follow-up on 10 December. Check that the dispatch URL starts out NULL. The sender checks the destination before making any delivery attempt, claims at most ten rows per invocation, and distinguishes unconfirmed acknowledgements. Confirm the full set of deployed functions and test high-volume dispatch before activation.
