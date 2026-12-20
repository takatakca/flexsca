# FLEXS competitive review 2 — HomeStars (Canada), RénoAssistance and SoumissionRenovation (Québec)

**Date:** 2026-12-09; refreshed 2026-12-13. **Signed:** Claude (Sonnet 5.5, cloud session), update: ChatGPT finalization audit. **Scope:** public pages only, no paid-account teardown. Complements COMPETITOR_BARK_REVIEW.md (Bark, 2026-12-06; official pricing page reopened 2026-12-10). Nothing here is a decision; items marked owner need Matt.

## What the competitors publicly say

**HomeStars** (https://www.homestars.com/how-it-works, /about-us, support article "Why should I pay a lead fee…")
- Posting a job is free for the homeowner; interested pros send a quote and the homeowner starts chats with them.
- Pros sign up free, give skills and service area, receive tailored leads and may express interest in as many as they like for free.
- The pro pays a lead fee only after the homeowner shortlists them; HomeStars calls shortlists "warm leads".
- Trust rests on homeowner reviews after the job; it calls itself Canada's largest network of community-reviewed home pros.
- A mobile app is offered for reviews.

**RénoAssistance** (https://www.renoassistance.ca/fr, search excerpt only)
- Quebec renovation service: quotes from "Entrepreneurs Vérifiés" with help from advisers for the project. Only the search excerpt was read; pricing and verification rules were not confirmed.

## FLEXS today (from repo notes, not re-tested here)
Category questionnaire, quotes side by side, verified-relationship reviews, credit wallet with Stripe code (no real purchase yet, by Matt's decision), in-app and email notices, agreement on acceptance, reporting, French and English, Quebec directory (see `FLEXS_RELEASE.md`, `TASK_QUEUE.md`).

## Findings worth keeping
1. **Fee timing is the main difference.** HomeStars charges the pro only after the customer shortlists; FLEXS charges credits to unlock a request. A shortlist-triggered fee would reduce pro risk but is a pricing and Stripe change. **Owner decision; not started.**
2. **Customer chooses among interested pros** (HomeStars) — FLEXS already shows quotes side by side, so the flow is comparable.
3. **Reviews are the trust engine** for both HomeStars and Bark. FLEXS has verified-relationship reviews; the public count is still near zero, so the gap is volume, not features. Nothing to build.
4. **Quebec angle:** RénoAssistance sells "verified" contractors. FLEXS directory data (public registers) can support a clear "what is verified and from which register" line on profiles; wording needs the owner's legal read (O6).
5. Not copied: guarantees, ratings claims, review counts or any number from competitors.

## Not verified
Competitor prices in Canada, review volumes, RénoAssistance verification rules and fees. No competitor account was created and nothing was purchased.


## 2026-12-10 public-page re-verification

- **HomeStars:** its official How it works page says job posting is free, customers can add project photos for more accurate quotes, matching alerts relevant local professionals, and homeowners compare quotes, profiles, work history and reviews. Contact details are shared at the homeowner's choice. The site footer exposes profession and city discovery pages. No paid pro account was created.
- **RénoAssistance:** the live detailed customer process confirms up to three quotes, an advisor who helps compare, and a 360-degree contractor process covering judicial record, current insurance, appropriate licences, solvency and customer experience. Its contractor FAQ says no joining/annual fee and payment only when a project is won, as a percentage. These are competitor claims, not independently audited certifications.
- **FLEXS comparison:** current repository code includes guided intake, side-by-side quotes, private contact entitlement, relationship-verified reviews, Quebec public directory and visible credit costs. It does not prove equivalent multi-factor contractor screening or live push delivery. Do not use verified-contractor wording based only on a public RBQ listing; O6 owner/legal review remains required.
- **Conversion model:** free homeowner posting and assisted matching (HomeStars/RénoAssistance) differ from FLEXS credit unlocks; this is a pricing/business decision, not a technical defect to change without Matt. HomeStars' photo step is a useful benchmark; FLEXS private attachments remain subject to production malware/quota/retention gates.
- **Performance limits:** no fresh side-by-side Web Vitals/Lighthouse numbers were available in this session. Historical FLEXS mobile CLS/image-size results remain documented elsewhere and are not represented as a current competitor speed comparison.

## 2026-12-13 — HomeStars Canada public re-verification and product comparison
Official public pages checked on 13 December 2026:
- Homeowners can post a job for free, add photos for more accurate quotes, receive interest from matched local professionals, compare quotes/profiles/work history/reviews, and decide when contact details are shared: [HomeStars — How it works](https://www.homestars.com/how-it-works).
- Professionals can create a free profile and express interest in leads without charge; the fee is triggered when the homeowner shortlists the professional and shares contact details: [HomeStars — Find leads in your area](https://www.homestars.com/pro/register). The Canadian App Store listing says the fee is shown before the pro responds and is a one-time introduction fee, not a guaranteed job: [HomeStars for Pros](https://apps.apple.com/ca/app/homestars-for-pros/id958027555).
- HomeStars publicly describes onboarding checks for company details, identity, regulated-trade credentials and some skills assessments: [HomeStars — Quality check](https://www.homestars.com/quality-check). These are HomeStars' own statements, not an independent audit.

### Comparison with FLEXS
FLEXS already has guided Quebec-focused intake, side-by-side quotes, professional profiles, relationship-verified reviews, a credit wallet, request agreements and moderation/reporting. The key commercial difference is fee timing: FLEXS charges credits to unlock a lead; HomeStars charges when the homeowner shortlists and shares contact details. HomeStars' photo step is a useful intake benchmark. Its trust/onboarding narrative is more explicit than a bare public-register listing, but FLEXS must not claim equivalent ID/licence verification without evidence and O6 legal approval.

### Useful, non-copycat opportunities
1. Keep the existing FLEXS credit model unchanged unless Matt makes a pricing decision. Improve the unlock screen so the credit cost, exactly what contact/lead information becomes available, and the no-guaranteed-hire condition are explicit; publish a clear credit dispute/refund rule before scaling.
2. Consider optional job photos in the guided intake, using the existing private-attachment design only after malware scanning, file-size/quota limits, access control, retention and consent are verified.
3. Show the source and last-checked date for each professional credential. Distinguish “listed in a public register” from identity, insurance or licence verification; obtain O6 legal review before “verified professional” wording.
4. Keep A8 opt-in push as the immediate feature gap versus mobile lead alerts, but do not call it live until O10 deployment, owner-managed VAPID configuration and real-device opt-in/delivery/opt-out/revocation are proven.

No HomeStars account was created, no lead or service purchased, and no competitor guarantee, rating or review count was copied.


## 2026-12-13 — Québec direct competitor re-verification: RénoAssistance

Official pages checked:
- Consumer flow: free/no-obligation intake, advisor helps define needs and budget, up to 3 verified contractor quotes, assisted comparison, and follow-up after selection.
- Their public 360° screening describes criminal-record checks, current insurance, required licences, solvency, customer experience/feedback, a verification report, and ongoing checks; the page says RBQ licence checks may be daily.
- Contractor economics: no membership or annual fee; payment only when a contractor wins a project, as a percentage of that project; up to 3 contractors may bid on one project, and contractors may bid on as many projects as they wish.

FLEXS comparison and action:
- FLEXS is self-service, guided intake with side-by-side quotes, profiles, relationship-based reviews, public-register sourcing and a credit wallet charged at lead unlock.
- PR #69 adds an explicit credit-use/no-guaranteed-job disclosure beside the final unlock action; pricing, wallet logic and Stripe are unchanged.
- Best next trust improvement: expose the source, scope and checked-at date for each public-register/credential datum. Do not label a provider "verified" based only on a public registry entry; O6 legal review and evidence are required.
- Customer project photos remain gated by private storage, malware scanning, access controls, quotas, retention and consent.

Sources:
- https://www.renoassistance.ca/fr/residentiel/comment-ca-fonctionne/renoassistance-en-detail
- https://www.renoassistance.ca/fr/entrepreneur/faq
- https://www.homestars.com/how-it-works
- https://www.homestars.com/pro/register
- https://www.homestars.com/quality-check


## 2026-12-13 — Québec direct competitor re-verification: SoumissionRenovation.ca

Official public pages checked:
- [Comment ça fonctionne](https://soumissionrenovation.ca/fr/comment-ca-fonctionne): free homeowner intake and comparison flow; the page says it connects the customer with up to three local certified contractors. It describes company registration, permits, background checks through SOQUIJ and online reputation screening.
- [Confiance et sécurité](https://soumissionrenovation.ca/fr/fr/confiance-securite): describes legal-business checks, SOQUIJ background screening, customer ratings, complaint/litigation follow-up, the ability to suspend/remove contractors and a Québec work guarantee up to $20,000 subject to its terms. The same page's qualification section refers to up to four quotes, so the competitor's own public pages are inconsistent on the quote count; do not rely on a single number.
- [Terms of use](https://soumissionrenovation.ca/fr/terme-d-utilisateur-du-site-web): says the platform does not guarantee that a suitable contractor will be found and disclaims guaranteeing that contractor information is accurate, current or error-free; customers are advised to verify details before signing.

### FLEXS comparison and safe improvement
The FLEXS migration `20261007051000_verified_customer_reviews.sql` requires a confirmed-email account, ownership of the request and an accepted professional quote; it enforces one review per request and blocks the provider from reviewing their own lead. It does **not** establish that the work was completed or certify work quality. This is a sound relationship-verification boundary, but public FR/EN copy should distinguish “confirmed customer with accepted quote” from “completed work” or “verified workmanship”. Obtain O6 legal review before changing badges or claims.

Do not copy SoumissionRenovation's conditional work guarantee or imply equivalent contractor screening without evidence. Preserve FLEXS's credit-unlock model and PR #69 disclosure; no pricing, Stripe, wallet or product-flow change was made. Competitor claims are self-published, not independently audited.
