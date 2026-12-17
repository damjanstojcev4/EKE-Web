# EKE News functional audit

13 December 2026 · staging · 76856fad plus the existing working tree

## A. Executive summary

**Hold for corrections.** An editor can publish a working article without a rebuild. The overview showed all nine records, including media and Big Story, in a single feed. The fifth publication left all five cards visible. Two featured links were clipped at 1024px. The shared reader updates the body from the API, while exported search and social metadata depend on a build snapshot.

**Working in local tests.** Authenticated publishing, scheduling, editing, unpublishing, deletion, cover visibility, date ordering, fallback navigation, default sidebar and clipboard copying. **Partial.** Media, Big Story, sharing, responsive layout and SEO. **Missing.** Separate media and Big Story sections, the four-item cutoff and Read more arrow and light-blue hover. No P0 demonstrated. Figma sign-off remains open because the brief supplied no frame or link.

## B. Requirements matrix

Evidence keys refer to section G. Results cover the local staging checkout. PASS applies to the stated case. PARTIAL identifies mixed coverage. NOT VERIFIED indicates an untested outcome.

| Requirement | Status | Evidence | Issue | Recommended Fix |
|---|---|---|---|---|
| Empty, one, three and four public records | PASS | L, 0/1/3/4 cards | Empty copy and counts correct | Retain cases |
| Five and nine records, maximum four, displacement | FAIL | L, 5/9 cards | Old fourth remains | Filter eligible rows before limiting to four |
| New publication first, old edit stays in place | PASS | L, qa-1 and qa-9 | Original timestamp retained | Keep publication sort |
| Published only, no drafts or future posts | PASS | L, B | Draft and scheduled records hidden | Retain boundary tests |
| Dynamic content, no fixed article data | PASS | L, O | Fresh titles rendered without build | Keep API source |
| Every card routes to correct story | PARTIAL | L, D | qa-9 clicked, other hrefs sampled | Exercise every card and slug |
| No overview pager, carousel or horizontal controls | PASS | W, O | Internal API paging retrieves entire archive | Bound public query |
| Four-card responsive layout, no clipped content | FAIL | W | Feature links clipped at 1024 | Constrain feature copy to available width |
| Read more SVG | MISSING | L, O lines 151–158 | Link contains text alone | Use shared decorative Arrow with accessible link text |
| Light-blue hover | MISSING | L, globals.css:9 | Navy text and transparent background unchanged | Apply existing light-blue token on hover, retain visible keyboard focus and verify contrast |
| Audio & Video follows Latest | MISSING | L, O | Media interleaved in feed | Render a separate section after Latest |
| Dynamic media titles, labels, URLs and thumbnails | PARTIAL | L, A | Labels and links work, no distinct thumbnail treatment | Define media card and fallback |
| Audio external destination | PARTIAL | L | Correct href, remote playback untested | Verify approved destination in browser |
| Video interaction per design | NOT VERIFIED | L | Watch video is an external anchor | Confirm external versus inline behavior |
| URL safety, completeness and reachability | FAIL | V | HTTP 200 for blank kind and URL, rendered VIDEO without playback, reachability unknown | Require kind and destination for MEDIA, validate both together |
| Media publication, edit, removal | PASS | L, qa-3/4 | Updated links rendered, draft and deleted reads 404 | Keep shared lifecycle |
| Empty media, missing thumbnails, responsive, no scrolling or pagination | PARTIAL | W, L | No crash without images, large empty areas, dedicated layout absent | Test final layout with and without images |
| Big Story component, placement, data, CMS | PARTIAL | L, O, A | Real label and feature styling only | Define selection and separate rendering |
| Correct details, title, date, category, cover and body | PASS | L, D, W | Latest news, 13 Dec 2026, cover and body rendered | Keep integration test |
| Rich formatting and optional fields | PARTIAL | D, B, L | Heading and paragraph supported, malformed blocks skipped, raw JSON editing | Add author preview and block validation feedback |
| Responsive body images and embeds | MISSING | V, src/lib/api/news.ts:13–39 | Blocks limited to heading, paragraph and list | Confirm permitted embed types before extending |
| Refresh, direct reader, 404 and API outage | PASS | D, L | Refresh works, 404 and 503 show alerts | Retain tests |
| Loading and malformed slug syntax | PARTIAL | PublicArticle.tsx:37–80 | Delayed loading observed, invalid guard present, malformed URL not independently exercised | Test slow and malformed inputs |
| Direct draft, unpublished and deleted reads | PASS | L, B | API returns 404, reader handles 404 | Also purge static metadata |
| Copy current URL | PASS | L at 390 and 1440 | Clipboard matched reader including query | Keep failure notice |
| Sidebar dynamic default, newest first, current excluded, click through | PASS | L | qa-9 showed 8,7,6,5 then opened 8 | Keep exclusion |
| Sidebar configured order and count | PARTIAL | R | Selected IDs override recency, four initially visible at most, up to twelve selected | Confirm editorial exception and count |
| Sidebar mobile, missing entries and images, no pager | PARTIAL | W, D, R | Stacks on narrow screens, missing-image navigation needs more coverage | Test partial data and expansion |
| Other News required by design | NOT VERIFIED | R | No supplied frame | Confirm before retaining or removing |
| Other News chronology and duplication | PASS | L, W, R | Default remainder excludes current and sidebar IDs | Retain disjoint results |
| Other News no pagination or carousel | FAIL | D, R | Three per page, up to nine, numbered buttons | Remove paging and revise regression expectation |
| Admin create, save, schedule, publish, unpublish, delete and confirm | PASS | L, B | Real login, modal confirmation and public changes observed | Keep lifecycle regression |
| Edit title, body, images, category and stable URL | PARTIAL | L, A | Title and body updated at same slug, default category and initial cover exercised, replacement and category switch unverified | Test replacement and explicit slug change |
| Required fields, malformed input, duplicate slug | PARTIAL | B, V | 409 duplicate and rejected invalid updates, media fields independent | Test full invalid form matrix |
| File validation and private covers | PARTIAL | B, L, V | Draft covers 404, published 200, size, extension and MIME checks in controller | Verify actual image decoding and invalid uploads |
| Rich-text safety | PARTIAL | B, V | Unsafe link rejected, no full sanitization audit | Keep typed blocks and safe schemes |
| Authentication, authorization, CSRF | PASS | L, B | Redirect, cookie login, protected writes, logout passed | Keep tests |
| Feedback and duplicate submissions | PARTIAL | A, D | Busy guard and notices present, rapid double submit untested | Add slow-submit test |
| Media CMS independent create, kind, URL, edit, publish, unpublish and delete | PASS | L | Both kinds administered through News | Preserve shared editor |
| Media thumbnail selection and URL validation UI | PARTIAL | A, V | Shared cover input, no dedicated workflow, invalid media cases untested | Show conditional requirements and preview |
| Homepage, public API visibility, ordering and limits | PASS | B, L | Homepage three, public page ordered before limit | Keep homepage separate |
| Date parsing, timezone, ties | PASS | L, B, D | UTC timestamps, Skopje display, ties by descending ID, DST tests | Maintain rules |
| Refresh manifest and generate pretty URLs | PASS | S | Nine local article exports from API | Refresh before release |
| Fallback before build and edited content | PASS | L | Reader resolved new slug and updated body | Clarify Admin help text |
| Stale metadata after removal | FAIL | S | Static snapshot outlives API visibility | Refresh and rebuild on removal or material edits |
| Article title, canonical, Open Graph, structured data and sitemap | PARTIAL | S | Nine News locations, generic reader metadata, global sitemap mismatch | Synchronize sitemap and exported routes |
| Staging noindex and production indexing | PARTIAL | S | Staging verifier passed, simulated production verifier failed | Recheck with representative project data |
| Typography, spacing, proportions and Figma parity | NOT VERIFIED | W | Seven sizes captured, no source frame | Compare against approved frames |
| Accessibility and keyboard | PARTIAL | L, W | Tab focus visible on Read more, repeated generic names | Add title context and screen-reader tests |
| Console and layout shifts | PARTIAL | L | No logged browser errors in successful populated run, CLS unmeasured | Measure slow images and delayed sidebar |
| TypeScript, lint, backend, API, Playwright, build and SEO | PARTIAL | G | Production-mode sitemap check failed | Resolve before sign-off |

## C. Admin Panel coverage

| Operation | News | Audio | Video | Big Story |
|---|---|---|---|---|
| Create and publish | Tested | Tested | Tested | Tested via placement |
| Edit and public refresh | Title and body | Title and URL | Title and URL | Shared flow, unverified |
| Draft and unpublish | Tested | Tested | Tested | Shared flow, unverified |
| Schedule | Tested | Shared | Shared | Shared |
| Confirm and delete | Tested | Tested | Tested | Shared flow, unverified |
| Image | Cover upload tested | Shared cover | Shared cover | Shared cover |

Media requires no developer or database intervention. Authors must enter structured JSON to format the article body and comma-separated IDs to curate related stories. A preview, field-specific errors and a story picker would reduce editing mistakes. The slug hint overstates the rebuild requirement for immediate reading. Editors can publish through the reader before the clean URL exists.

## D. Backend and database

News is the shared entity. Placement, mediaKind, mediaUrl, relatedIds, contentJson, slug, cover and hero data live on News. There is no independent Big Story or media store, endpoint or editor. The existing representation handles both media kinds. The key gap is a rule connecting placement, kind and URL. MEDIA with no kind falls through to the Video label. Public paging accepts category, with no placement-specific selection. Selecting four mixed rows then filtering them can underfill Latest.

Public visibility requires published and publishedAt at or before now. The page query orders by publishedAt descending then id descending, while the admin list uses creation order. Homepage uses its own top-three query. The editing experiment preserved qa-1's timestamp and position. In the first run qa-8 and qa-9 shared a second and appeared in descending ID order. Test database was in-memory H2. Hosted database and proxy behavior remain unverified.

## E. Frontend and design

**Big Story is partially implemented.** A real BIG_STORY record receives a label and feature layout inside Latest. No dedicated section or placeholder story was found. Confirm whether it is exclusive, how multiple selections resolve, what replaces an empty slot and whether it counts toward Latest. Confirm whether open calls and featured posts count, how many media items to show, video playback, sidebar count and the need for Other News.

**Read more.** At 390 and 1440, the sampled anchor contained only text. Both normal and hover text computed to #212c5d on transparent. The shared light blue is #4da6ff. The existing Arrow used by Other News is a candidate pending design confirmation. Keep keyboard focus distinct. At 1024, both the first card and Big Story ended at x=1035.05. Clipping hides the overflow from the page-width test. Missing covers leave conspicuous gaps in the desktop list.

**Sharing.** At 390 and 1440, the query reader encoded the complete URL and the title “Music & culture #9 — Битола” where applicable. For the exported route, simulated preview and production origins used their own address. Five real popup clicks per viewport were intercepted locally. No third-party pages, messages or posts were sent. Device apps, provider acceptance and live preview cards remain unverified.

| Requirement | Status | Evidence | Issue | Recommended Fix |
|---|---|---|---|---|
| Facebook | PASS | P, /sharer/sharer.php, u | URL-only link relies on OG | Refresh snapshot |
| LinkedIn | PASS | P, /sharing/share-offsite/, url | Same preview dependency | Refresh snapshot |
| X | PASS | P, twitter.com/intent/tweet, url and text | External handoff untested | Check on device |
| WhatsApp | PASS | P, wa.me, combined text | App launch untested | Check on device |
| Pinterest | PARTIAL | P, /pin/create/button/, url, media and description | Absolute image correct, no-image flow unverified | Test missing image |
| Email | PARTIAL | P, mailto subject and body | Encoded title and URL, mail client untested | Verify configured client |
| Manual sidebar chronology | FAIL | P, relatedIds 1,8,9 on 9 showed 1 then 8 | Older selection first, self excluded | Sort eligible selections unless editorial order approved |

## F. Prioritized issues

| Priority | Finding | Reproduction and expected result |
|---|---|---|
| P0 | None demonstrated | Access tests passed within scope |
| P1 | Unbounded Latest and missing media section | Publish five eligible stories then add media. Expect four followed by media. All remain mixed |
| P1 | Manual sidebar order | Assign older ID before newer. Expect newest first. Stored order wins |
| P1 | Other News paging | Open newest of nine. Expect static list. Page controls appear |
| P1 | Stale publication metadata | Export, then edit or withdraw. Expect current public data. Title and OG retain original even after API 404 |
| P1 | Production-mode SEO verification | Refresh with no public projects. Expect only valid paths. Sitemap still includes missing disera |
| P2 | Read more arrow, hover and tablet clipping | Hover at 1440, resize to 1024. Expect visible arrow and changed color. Neither appears and feature link clips |
| P1 | Incomplete media and missing-cover spacing | Omit cover, inspect desktop grid. Large unused areas remain. Validate media fields before publication |
| P3 | Redundant fetching and authoring friction | Overview loops over all pages. Curated sidebar may request 12 IDs plus recent feed. Editor requires JSON and raw IDs |

Big Story scope and Other News retention need a design decision. No separate unused sidebar component was found in the active path. MoreNews imports ArticleSidebar directly.

## G. Evidence and reproduction

Frontend paths below are relative to Frontend/ece-website. Backend paths are relative to Backend/ece-website/src/main/java/com/ece/ece_website unless indicated.

- **L** [Local workflow log](workflow.txt). Extended scripts/news-integration-qa.mjs using loopback servers, disposable H2, temporary uploads and an anonymous Edge context separate from Admin. Publish qa-1 through qa-9 in order, mark 2 BIG_STORY, 3 AUDIO and 4 VIDEO, apply covers to 5–9. Read newest, refresh, click sidebar, edit and delete 1, edit, unpublish and delete 3/4. Counts preceding arrays in the log are scenario labels. Count array entries for actual results after deletions.
- **B** Maven offline package with forkCount=0, 42 passed, zero skipped. Test sources NewsApiTests.java:65–291, NewsMigrationTests.java:21 and FullIntegrationApiTests.java:30–51 cover visibility, migrations, admin writes, duplicate slug and unsafe link rejection. The original fork stalled. Only the completed run is counted.
- **D** TypeScript, ESLint, Next webpack production build and normalized static export passed. Seven Edge tests passed on an alternate local port using tests/news-details.spec.ts:4–110 and tests/news-publication.spec.ts:4–130. Includes fixture refresh, sidebar content, Other News page 2, API errors, legacy publication and DST. Existing pagination assertion conflicts with the brief.
- **O** src/app/news/page.tsx, src/components/news/PublicNewsList.tsx:23–45,64–70,113–158. Homepage src/components/home/NewsSection.tsx:14–16.
- **R** src/components/news/MoreNews.tsx:9–53,60–105, ArticleSidebar.tsx:23–79, PublicArticle.tsx:37–148 and ArticleShare.tsx:13–105.
- **A** src/app/admin/AdminDashboard.tsx:410–536,805–940,1366–1461. News entity and deploy/staging/migrations/002-news-details.sql at repository root.
- **V** repository/NewsRepository.java:16–33, service/NewsService.java:20–29, controller/NewsController.java:36–175 and service/ContentValidation.java:14–35. Browser API under /api/news included GET collection, homepage, public?page=0&size=12, public?page=0&size=14, slug/{slug}, POST collection and PUT/DELETE /{id}. Selected public/{id} responses were simulated in P. Manifest used public?page=0&size=100 and /api/projects/public.
- **P** [Exported-route probe](sharing.txt). Local Edge interception of both hostnames using the same production-mode HTML. Delayed API, changed title, manual sidebar IDs, then 404 and reload. Loading text and unavailable alert rendered. The HTML title and OG retained the old title.
- **S** Four SEO unit tests passed. Default staging verifier passed across 15 pages. The checkout manifest contains only unavailable for News. Ran scripts/refresh-route-manifest.mjs:1–49 in a disposable copy, built with SEO_ENVIRONMENT=production and PRODUCTION_SITE_URL=https://qa.example.org. All nine article directories and sitemap entries existed. qa-9 had index/follow, self canonical, article OG and Article JSON-LD. Reader had noindex/nofollow, shared /news/read/ canonical and website OG. Client title cannot supply crawler previews. scripts/verify-seo.mjs:210 failed at 18 locations versus 17 expected. src/app/sitemap.ts:13–18 uses mock projects and included /projects/disera/ with no corresponding file in this empty-project fixture. See src/app/news/[slug]/page.tsx:10–47 and src/lib/api/news.ts:42–65.
- **W** [Repeat run](repeat.txt) with reduced motion for capture so offscreen text reveals are visible. Added an audio thumbnail, an image on edit, a blank required-field attempt and an incomplete MEDIA submission. The last record saved with HTTP 200 and appeared as VIDEO with no playback link. Full-page Edge captures at 900px viewport height. Document width matched the viewport in all fourteen checks. Width alone misses clipped descendants. Mobile results use viewport emulation. Hardware, screen readers and live staging/production were outside this local run.

| Width | Overview | Article |
|---|---|---|
| 320 | [Overview](overview320.jpg) | [Details](details320.jpg) |
| 390 | [Overview](overview390.jpg) | [Details](details390.jpg) |
| 576 | [Overview](overview576.jpg) | [Details](details576.jpg) |
| 768 | [Overview](overview768.jpg) | [Details](details768.jpg) |
| 1024 | [Overview](overview1024.jpg) | [Details](details1024.jpg) |
| 1440 | [Overview](overview1440.jpg) | [Details](details1440.jpg) |
| 1920 | [Overview](overview1920.jpg) | [Details](details1920.jpg) |

## H. Implementation plan after approval

1. **Confirm design and editorial rules.** Resolve the open questions in E against the actual frames, including the placement of the arrow and the intended light-blue hover treatment.
2. **Backend and database.** Keep the shared News model. Add placement-aware public filtering before the four-item limit, keep publication and ID ordering, and enforce valid media combinations at publication. Review existing data before tightening constraints.
3. **Admin.** Make media requirements conditional, clarify URL availability, preview JSON content and cover changes, and test invalid submissions, duplicate clicks and category changes.
4. **Frontend.** Split the approved sections, remove prohibited paging, fix featured bounds and missing-cover layouts, restore the shared SVG and accessible hover/focus behavior. Enforce the agreed sidebar ordering and eliminate unnecessary requests.
5. **Release checks.** Align the sitemap with the export manifest. Establish refresh and rebuild timing for publication, edits and withdrawals. Retest old URLs, previews, all seven widths, keyboard use and approved Figma frames. Replace the pagination regression assertion and repeat the production-mode verifier.

No application fixes, commits, pushes, shared content changes or deployments were made.

