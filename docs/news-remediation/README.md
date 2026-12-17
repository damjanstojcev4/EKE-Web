# EKE News remediation

13 December 2026 · staging · local verification against the working tree

**Recommendation — ready for a scoped commit and staging deployment after review. Hold production.** Ship the API and frontend together. The production sitemap check fails independently of the corrected News layouts. No commit, push, deployment or shared content change was made.

## Implementation and verification

| Requirement | Before | After | Verification |
|---|---|---|---|
| Read more | Plain text, no hover | Shared compact SVG, text transitions to #4DA6FF on hover and keyboard focus | Image loaded and computed hover checked at seven widths |
| Feature bounds | Two links ended at x=1035 on a 1024px page | Overlapping grid tracks replace the absolute fixed-width panel. Copy contributes to row height | Two featured cards and two ordinary cards checked inside article and viewport |
| Latest | Entire feed including media | First four eligible stories in API order. Fewer when unavailable | Empty, three, four, five and larger feeds. Two-page public integration and mixed placement fixtures |
| Publication lifecycle | No displacement | Newest first, edits retain rank, removal fills vacant slot | Five real Admin publications, edit and confirmed deletion, anonymous browser assertions |
| Ordering | Curated IDs could reverse dates | Published date DESC then ID DESC from API. ID membership keeps the original order | Backend ties and boundary tests. Sidebar input 1,17,14,16,15 on 17 rendered 16,15,14,1 |
| Audio & Video | Mixed with articles | Separate section immediately following Latest. Each valid card is a secure external link | Both popups intercepted at their configured URLs. Missing cover and unsafe scheme fixtures |
| Media management | Could publish without kind or URL | Publishing or scheduling requires kind and destination. Invalid legacy cards skipped | H2 tests, HTTP 400 and visible Admin error, valid publish, cover replacement, URL edit, unpublish, delete |
| Big Story | Partially visible | Excluded from public listings. Data and editor retained | Mixed-feed fixture and homepage query test |
| Homepage | Mixed records could displace stories | Three newest eligible articles, independent of the four-card News page | Backend test confirms public collection remains unrestricted |
| Details and sidebar | Selected IDs required extra requests | Same reader and sidebar, current article excluded, four default cards, selected IDs ordered by feed | Refresh, 404, 503, sidebar navigation and ordering tests |
| Other News | Three per page, nine maximum | All remaining eligible articles, no pager or duplicate sidebar rows | Twelve links asserted in sequence plus existing detail regression |
| Sharing | Existing six channels and copy control | Preserved | Encoded current URL and title, clipboard equality at seven widths. Intercepted Facebook, LinkedIn, X, WhatsApp and Pinterest popup navigation at 390 and 1440. Verified mailto subject/body |
| Responsive | Clipped featured links at tablet width | No detected horizontal overflow or clipped controls | Browser geometry and screenshot checks below |
| SEO | Stale snapshots and extra project URL | Refresh plus rebuild updates News metadata. Production sitemap still fails | Two disposable production-mode exports below |

## Reuse and design choices

The shared Button already chooses Arrow with public/assets/vector12.svg for its dark outline variant. News sidebar and Other News also use this SVG. Read more retains its existing text-link treatment and spacing, using Arrow directly and Tailwind's brand-blue token. No shared component, global stylesheet, new dependency, entity, migration or Admin UI change was needed.

GET /api/news/public remains the source for both article and media cards. The shared hook reads the existing pages of up to 100 records, deduplicates by ID and retains server order. It loads the full published feed to cover all media and Other News. This costs more on large archives, especially for details. A future filtered API could reduce transfer. Changes appear on the next fetch or reload. There is no live subscription.

Latest includes eligible non-media, non-Big Story placements, including open calls. Cards need a title and routable slug. Audio & Video prefers a cover, falls back to hero and otherwise shows text. HTTP(S) URLs without credentials open in a new tab with noopener and noreferrer. There are no added players or detail routes. Empty media sections are omitted. Figma was unavailable. The one-column mobile, two-column tablet and up-to-three-column desktop grid, rounded image treatment and navy arrow beside light-blue hover text follow existing EKE conventions. Big Story remains deferred.

## Results

- Offline Maven package with forkCount=0 and isolated H2 passed **43/43**, previously 42. New coverage checks publication validation and homepage filtering.
- TypeScript, ESLint, Next webpack build, static export and normalization passed. SEO unit tests **4/4** and staging verification across **15 exported pages** passed.
- Playwright **22/22** in Edge on an alternate local port. **10 News tests** versus seven previously, seven project detail regressions and five public integration tests. See [browser run](browser.txt).
- [Admin integration](admin.txt) passed against the newly built local JAR with temporary uploads, disposable H2, real login, CSRF, private image checks, scheduling and signed-out public reads. No shared data was used.
- No browser console or page errors in the populated responsive test. Width and element bounds checked after fonts and image decoding. Geometry remained stable over two animation frames. This does not measure field CLS under slow networks. Viewports emulate widths, without physical devices, native mail clients or third-party delivery.

## Visual evidence

Full-page captures use local fixtures, reduced motion and a 900px viewport height. The repeated image is test data.

| Width | News | Details |
|---|---|---|
| 320px | [Overview](overview320.jpg) | [Article](details320.jpg) |
| 390px | [Overview](overview390.jpg) | [Article](details390.jpg) |
| 576px | [Overview](overview576.jpg) | [Article](details576.jpg) |
| 768px | [Overview](overview768.jpg) | [Article](details768.jpg) |
| 1024px | [Overview](overview1024.jpg) | [Article](details1024.jpg) |
| 1440px | [Overview](overview1440.jpg) | [Article](details1440.jpg) |
| 1920px | [Overview](overview1920.jpg) | [Article](details1920.jpg) |

## SEO and production release blockers

1. **Static snapshots.** The browser requests current article content. Exported head tags, structured data and sitemap entries persist until regeneration. A new slug uses the shared noindex query reader until a fresh build. Its preview is generic. On a disposable copy, a simulated public feed renamed qa-9 and omitted qa-7 and qa-8 to model deletion and unpublishing. Running scripts/refresh-route-manifest.mjs and rebuilding changed the title and og:title to Revised workshop | EKE. Both omitted paths disappeared from out/news and sitemap.xml. The original checkout manifests were untouched.
2. **Production sitemap failure.** The first production-mode build at the reserved qa.example.org origin contained nine test articles and no public projects. Verification failed at scripts/verify-seo.mjs:210 with 18 locations versus 17 expected. Following refresh it failed again with 16 versus 15. Both included /projects/disera/ without an exported page. src/app/sitemap.ts uses mock project details independently of the route manifest. Align project sitemap selection with actually exported, indexable projects and rerun verification. [Failure output](seo.txt)
3. **Release process.** The inspected .github/workflows/frontend.yaml and ci.yml build without refreshing the manifest. The frontend workflow packages dist while the verified local export is out. Confirm the artifact path and any external release steps. The current refresh script also takes all public News slugs, including MEDIA and BIG_STORY records, so older or refreshed static routes can still exist outside the filtered lists. Agree on direct URL and indexing rules before production. Recommended process with approval: refresh from the intended public API, review removals and eligible placements, build, verify SEO, replace the published export including removal of obsolete files, and refresh cached previews. No workflow or hosting changes were made.

## Files changed by this remediation

Under Backend/ece-website/src/main/java/com/ece/ece_website, modified controller/NewsController.java, repository/NewsRepository.java and service/NewsService.java. Under Backend/ece-website/src/test/java/com/ece/ece_website, modified FullIntegrationApiTests.java and NewsApiTests.java.

Under Frontend/ece-website, modified src/components/news/PublicNewsList.tsx (already dirty), src/components/news/MoreNews.tsx, scripts/news-integration-qa.mjs and tests/news-details.spec.ts. Added src/components/news/usePublicNews.ts and tests/news-overview.spec.ts.

Added docs/news-remediation/README.md, browser.txt, admin.txt, seo.txt and the fourteen linked JPEGs. No tracked files removed. Existing unrelated changes and the original QA evidence were preserved. Tests exercised the whole working tree, so review the pre-existing hunks in PublicNewsList.tsx before staging changes.

