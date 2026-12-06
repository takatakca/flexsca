# FLEXS competitive review — Bark.com (Canada)

**Date:** 2026-12-06  
**Owner's instruction:** analyse one direct competitor and add only useful, verifiable improvements.  
**Scope:** public product pages and the FLEXS repository/production notes. This is not a paid-user teardown.

## Competitor selected

[Bark.com Canada](https://www.bark.com/en/ca/how-it-works/sellers/) is a direct marketplace competitor: customers submit a service request, Bark matches professionals, and professionals pay credits to contact selected leads.

## What Bark publicly documents

- Customers describe a need through a guided questionnaire; Bark matches requests to suitable professionals. [Bark help centre](https://help.bark.com/hc/en-us/articles/13342669635484-What-is-Bark-and-how-does-it-work)
- Customers can compare professional profiles, reviews and quotes, and filter by location and reviews before contacting a professional. [Bark customer flow](https://www.bark.com/en/ca/how-it-works/)
- Professionals receive matching leads, described as hot/live when placed, and can contact customers by phone or email after paying to make an introduction. [Bark for Pros](https://www.bark.com/en/ca/how-it-works/sellers/)
- Bark lists mobile apps for customers and professionals. Its Canadian App Store listing says the free app (with in-app purchases) receives customer requests wherever the professional is, and supports tailored introductions and direct calls from the phone. [Bark for Professionals — App Store](https://apps.apple.com/ca/app/bark-for-professionals/id1206370169)
- Bark's customer app listing explicitly describes comparing profiles, reviews and quotes, filtering by location/reviews, keeping requests and conversations in one app, and contacting pros for quotes. Its request flow also displays SMS phone-number verification. [Bark customer flow](https://www.bark.com/en/ca/how-it-works/)
- Bark's Canadian pricing page says professionals see the credit cost upfront, follow-up messages are free, and it advertises a first-credit-pack credit-return guarantee if no business is won. That guarantee is a competitor marketing offer, not a feature to copy without a separate fraud/unit-economics decision. [Bark Canada pricing](https://www.bark.com/en/ca/sellers/pricing/)
- Bark also advertises an **Enquiries** beta for selected services: customers call/book a professional directly, with fewer competing pros; the professional sets availability hours and filters by location and answers, and credits are charged when the customer calls. The minimum profile standard it lists is a logo, phone, description and review/rating threshold. [Bark Enquiries help](https://help.bark.com/hc/en-ca/articles/28123290070428-How-to-use-Enquiries-to-get-more-calls)
- Bark's model uses credits for introductions and advertises no commission on the professional's won job. [Bark Canada pricing](https://www.bark.com/en/ca/sellers/pricing/)

## FLEXS capabilities already present

Verified in the current repository and release records:

- Quebec-oriented service directory, category-specific request intake, customer and professional workspaces.
- Quotes displayed side by side, with price/date sorting and accept/decline/message actions.
- Professional profiles and verified customer-relationship reviews.
- Credit wallet and Stripe checkout with signed webhook processing and idempotent fulfilment/reversal code.
- In-app notices and SMTP email notifications; due reminders are collected every five minutes even when the app is closed.
- Service-area matching by city/province (not geospatial radius matching).
- A recorded agreement when a quote is accepted, completion confirmations from both sides, and request-linked reporting/moderation.
- Capacitor Android/iOS project files exist; Android has compiled in a cloud session, but a real-device run and store publication are not evidenced.

Sources in the repository: [FLEXS release scope](FLEXS_RELEASE.md), [mobile app readiness](MOBILE_APPS.md), [deployment and production gates](DEPLOYMENT.md), [task queue](TASK_QUEUE.md).

## Gaps worth closing

1. **Push alerts for new matching leads and important account updates.** FLEXS currently has in-app notices and SMTP email; its own UI states that device push is not enabled. Bark offers a professional mobile app and immediate lead alerts. This is the clearest competitive gap.
2. **Customer phone verification at request intake.** Bark's public request flow shows SMS verification. FLEXS has account-phone confirmation and call protection code, but the real SMS/call path is still disabled pending the owner's Twilio/MIMT secrets. Do not describe a supplied phone as verified.
3. **True distance/radius matching and availability-led direct enquiries.** FLEXS currently uses city/province matching and has no documented professional availability schedule or direct customer-call booking path; don't imply radius or drive-time precision. Bark's Enquiries is a limited beta, so this is a second-wave opportunity after the core push/phone gates.

## Selected add-on: consent-based push notifications

Implement one provider-light notification layer, not a new paid SaaS subscription:

- Web/PWA Push using the standard Push API and a self-managed VAPID key pair.
- Capacitor native push adapters only when the owner's Apple/Google credentials and store/device work are available.
- Push only a generic event and a safe deep link; never include customer name, phone, email, address, quote text or attachments in the payload.
- Explicit per-account opt-in, separate preferences for new leads/messages/reminders, unsubscribe/revoke, device-level subscription cleanup, idempotent delivery and retry visibility.
- Keep SMTP and the in-app inbox as fallbacks. Never send if the user has opted out.

**Release gates:** backend workflow O10 must be repaired first (the current deployment identity receives HTTP 403 before SQL); push delivery must be added to the existing consent/notification preference model; VAPID private material belongs only in Supabase function secrets, never Git or chat. Native push additionally depends on O7 (store accounts, signing and device verification). No paid provider is required for Web Push itself.

## Interim delivery — December 6, 2026

PR #62 is merged as `e28338c`. FLEXS now offers generic, opt-in browser alerts while the professional workspace remains open in a background tab. Permission is requested only after a click, consent is stored per account on that device, the payload contains no customer details, the alert is localized in French/English, and the preference can be revoked. The feature does **not** work when all FLEXS tabs are closed and is not Web Push or native push.

## Decision

Do not ship a fake "push enabled" switch or call a foreground browser alert native push. The full competitive improvement remains the complete opt-in PWA/native push path above, tracked as A8/O12; backend deployment, VAPID configuration and device verification are still required. All independent FLEXS features remain available while those gates are resolved.

— Signed: Taktak
