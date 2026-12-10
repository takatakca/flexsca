# Owner items: what could be checked without the owner (2026-12-10)

Read-only, from the agent sandbox. Nothing was changed. The sandbox goes through an egress proxy, so DNS and TLS answers describe the proxy, not the origin.

| Item | Checked | Result | Still needs the owner |
|---|---|---|---|
| O13 hosting | `curl -I https://flexs.ca` and `https://www.flexs.ca` | HTTP/2 200 on both, `server: nginx`, with CSP, HSTS (`max-age=31536000`), Permissions-Policy and Referrer-Policy present. Both hosts serve the same headers. | Which path is primary (Coolify or FTPS/MochaHost). The headers prove the live origin sends the security headers, not which host it is. DNS and certificate of the origin cannot be read through the proxy. |
| O11 `flex.ca` | not reachable | The sandbox network policy refuses `flex.ca`, so the parking page could not be re-read. No further probing was done. | Who owns `flex.ca` and whether the parking is intended. |
| O5 Twilio | not retested | `lead-call-inbound` returned 503 at the last test; a POST test was refused earlier and is not retried. | The three Twilio secrets and the inbound webhook. |
| O2, O6, O7, O8, O12 | none can be started | Each needs a purchase, a legal reading, store accounts, optional keys, or a push key. A8 (Web Push) is blocked by O10/O12. | Owner action for each. |
| O10 | not changed | Deploy workflow last run 2026-12-06 01:02 UTC failed with Supabase 403. Not relaunched until the token is replaced. | New token plus a backup/PITR proof of 48 h or less. |

Security-headers note: the earlier owner item "Coolify sending security headers" appears satisfied on the live site (headers above). It is a read of the live response only.
