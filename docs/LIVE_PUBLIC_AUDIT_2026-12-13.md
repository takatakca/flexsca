# FLEXS — live public and SEO read-only audit

**Checked:** 2026-12-13 23:18 HNE  
**Repository main at final CI check:** `f3c167f2f822b4c6cbfc4556624981d94cf558a2`  
**Public inspection:** TinyFish fetch-content, TTL 0; no login, forms, purchases or changes.

## Results

| URL | Result observed |
|---|---|
| `https://flexs.ca/` | English homepage content, title/description, canonical and social metadata returned |
| `https://flexs.ca/?lang=fr` | French homepage title/description/content and language `fr` returned |
| `https://flexs.ca/healthz` | Body `ok` returned |
| `https://flexs.ca/services/plumbing` | English page title, description, canonical, social metadata and content returned |
| `https://flexs.ca/services/plumbing?lang=fr` | French title, description, language and content returned |
| `https://flexs.ca/robots.txt` | File returned; private/workspace paths disallowed and sitemap explicitly references `https://flexs.ca/sitemap.xml` |
| `https://flexs.ca/sitemap.xml` | Valid sitemap index with five child sitemaps |
| `https://flexs.ca/sitemap_index.xml` | App 404 fallback; not referenced by robots.txt |
| `https://flexs.ca/sitemap-index.xml` | App 404 fallback; not referenced by robots.txt |

The fetch tool did not expose origin HTTP response status headers or the currently served bundle SHA. Returned content is not an HTTP status assertion or proof of the serving origin.

## Sitemap children

- `sitemaps/pages.xml`: 186 URLs.
- `sitemaps/directory-1.xml`: 40,000 URLs.
- `sitemaps/directory-2.xml`: 40,000 URLs.
- `sitemaps/directory-3.xml`: 40,000 URLs.
- `sitemaps/directory-4.xml`: 35,634 URLs.

The fetch output displays at most 5,000 directory URLs per child. This confirms sitemap documents and reported counts, **not** every URL's status, uniqueness, quality or indexability. A full directory quality/dedupe crawl remains outstanding.

## Robots interpretation

The Plumbing page does not expose an explicit `robots` meta directive in fetched metadata. Without a robots meta tag or X-Robots-Tag, the default is index/follow; this is not by itself a missing-directive defect. Do not add one just to make the tag explicit.

The similarly named `/sitemap_index.xml` route is an unreferenced alias. The canonical sitemap path advertised in robots.txt is `/sitemap.xml`, which works. No fix is warranted for the alias unless a verified external backlink or owner SEO requirement later establishes a need.

## Remaining checks / authority

- O13 remains owner-only: Coolify vs FTPS/MochaHost authoritative origin and trigger chain are not decided. No DNS, hosting, deployment or SEO-output change was made.
- No authenticated journey, real checkout, card payment, real lead unlock, email, SMS, native push, mobile device or first independent sale was tested.
- No live SHA identity or server response status was returned by this inspection.
