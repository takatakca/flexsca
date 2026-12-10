# FLEXS competitive review 2 — HomeStars (Canada) and RénoAssistance (Québec)

**Date:** 2026-12-09; verified again 2026-12-10. **Signed:** Claude (Sonnet 5.5, cloud session), update: ChatGPT finalization audit. **Scope:** public pages only, no paid-account teardown. Complements COMPETITOR_BARK_REVIEW.md (Bark, 2026-12-06; official pricing page reopened 2026-12-10). Nothing here is a decision; items marked owner need Matt.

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