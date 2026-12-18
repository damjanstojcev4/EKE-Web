# Phase 9 · Global CSS foundation

## Review snapshot

Local staging at `af1661dd` matched its local origin/staging reference. The only initial working-tree entries were the three untracked contact-email n8n HTML files under docs. The preceding About/session migration is commit `d05fcac4`. No standalone About report was found in the tracked repository. The starting measurements supplied with the request were reproduced from the current source, including the subsequent navigation and public-page styling commit.

## Cascade decisions

The root layout imports globals.css once and sets both next/font/local variable classes on body. Installed Tailwind 4.3.3 runs through the PostCSS plugin. The Tailwind import declares theme, base, components and utilities in that order and supplies Preflight. The theme stylesheet retains its exact-value brand colors and inline aliases for the Google Sans and Flex variables. Normal unlayered author rules previously outranked even later, more specific normal utilities.

The new base block follows the imports. It owns document scaling and color variables, selection, clipping, body typography and background, scroll behavior and the effective header scroll offsets (154 design units and 112px at mobile widths). It keeps the reduced-motion override, touch highlight and keyboard outline. The existing mobile paragraph base rule and legacy rich-text exceptions keep their scopes. Preflight supplies border-box, zero margins, block images, inherited control fonts and inherited anchor color. The link decoration default stays explicit in base. Main uses its initial visible overflow. No layer or important change was applied to shared component rules.

| Removed JSX modifiers | Former conflict and verification |
|---|---|
| 227 spacing | The unlayered h1/h2/h3/p margin shorthand reset every edge and defeated utility longhands. Removed it in favor of Preflight. Also simplified redundant wrappers, list and responsive variants where no competing selector owned the margin. Measured element rectangles and computed margins across page and populated-fixture captures. |
| 7 link underlines | The unlayered anchor decoration beat ordinary underline and hover variants. Moving decoration to base restored normal utility ordering. Checked hover on Privacy and Contact and the News/Project unavailable states. On the populated Project detail back link, an ordinary underline had previously been masked. Removed that dormant class to preserve its original appearance. |
| 8 control typography | The old button font shorthand overrode normal weight, size and leading. Preflight supplies inheritance. Compared actual font family, size, weight and line height on populated pages and control states. Kept six Contact size/leading modifiers where independent CTA selectors still win. |
| 1 disabled cursor | The unlayered button pointer beat About's disabled document cursor. The pointer default now lives in base. The documents still compute to not-allowed, retain their accessible labels and receive the same keyboard outline. |

The changes cover seven migrated public page files and nine feature components, including session listings, Contact controls, news article/list/sidebar and Project cards/list/detail. They touch styling tokens only.

### Remaining 40 JSX modifiers

| Location | Count | Context for the next migration |
|---|---:|---|
| About | 8 | Four Footer dimensions, two native document-button dimensions/alignment and two partner Stripe overrides. The shared CTA selector sets width and space-between; the partner selector sets Stripe width and margin. |
| Opportunities | 3 | Header CTA color and responsive Footer height. |
| Contact page, ContactForm and PartnerFormNotice | 10 | Shared CTA and button interaction colors plus six font-size/line-height overrides for .contact-cta and .site-button. |
| Shared UI | 5 | Shared button foreground and interaction variants. |
| SessionListings | 5 | Action and lifecycle colors, including first-card descendant styling. |
| Project card, list and detail | 9 | Filter selection, CTA foreground and hover/focus treatments. |

These are retained compatibility sites. Some are conservative carryovers alongside competing utility variants. The count does not establish that each is independently essential in every state. The next phase should define explicit Button size, tone, interaction and disabled variants and Stripe width/spacing variants. Start with About document controls, Contact CTAs and project filters where the competing declarations are visible in both owners.

## CSS accounting

PostCSS declarations across src, comma-separated selector entries in globals.css, on-disk source bytes and occurrences of important utilities in TSX. The plain-text token “together!” is prose and excluded.

| Metric | Before | After |
|---|---:|---:|
| Authored declarations | 2,387 | 2,378 |
| Global declarations | 1,386 | 1,377 |
| Global selector entries | 500 | 488 |
| Global stylesheet bytes | 56,059 | 55,909 |
| CSS important, total / global | 96 / 93 | 96 / 93 |
| JSX important modifiers | 283 | 40 |
| Unique exported CSS assets | 10 | 10 |

Exported HTML stylesheet links were deduplicated per route. Columns show raw / gzip / Brotli bytes, summing each asset compressed independently with Node zlib defaults.

| Route or asset set | Before | After |
|---|---:|---:|
| Home, homepage-preview, About, News, Opportunities, 404 and not-found | 207053 / 33001 / 25155 | 203118 / 32532 / 24788 |
| Training | 207559 / 33300 / 25395 | 203624 / 32831 / 25028 |
| Projects | 211575 / 34001 / 25995 | 207640 / 33532 / 25628 |
| Project detail shells | 209055 / 33680 / 25689 | 205120 / 33211 / 25322 |
| News detail | 208118 / 33378 / 25458 | 204183 / 32909 / 25091 |
| Contact | 207384 / 33189 / 25291 | 203449 / 32720 / 24924 |
| Privacy Policy | 207412 / 33240 / 25351 | 203477 / 32771 / 24984 |
| Login | 211972 / 34598 / 26461 | 208037 / 34129 / 26094 |
| Admin | 223530 / 37034 / 28666 | 219595 / 36565 / 28299 |
| All unique assets | 237234 / 41413 / 32221 | 233299 / 40944 / 31854 |

The shared payload decreased by 3,935 raw bytes, 469 gzip bytes and 367 Brotli bytes on every measured route. Page-load time, rendering time and production transfer were not benchmarked.

## Verification

Local production builds used Next 16.4.6, webpack, static export and the existing postbuild normalization. ESLint, tsc, four SEO unit tests and exported SEO verification passed. The verifier checked metadata, canonicals, social images, structured data, robots and sitemap on 14 staging pages. The regression suite passed 46 cases and skipped the opt-in live Spring Boot lifecycle, which requires a disposable authenticated backend. Fixture-driven tests exercised successful and failed submissions, admin editing, listing navigation, rich text, detail shells, training states and overflow.

Browser evidence is local under `.tmp/phase9/`. Paired captures use Edge 158.0.4370.61, device scale factor 1, reduced motion and an 800px viewport height. Screenshots cover the viewport. Geometry and computed-style probes also cover rendered elements below it. The outage fixture returns a controlled 503. The populated fixture runs against both an isolated build of the original staging source and the candidate. It covers the eight public families, both detail shells, login and the unauthenticated admin entry. Authenticated admin interactions are covered by Playwright fixtures. Dedicated keyboard and hover probes on About, Contact, Projects and Privacy matched at 390 and 1440px.

The populated comparison covered 108 route/width pairs at 390, 700, 701, 768, 769, 1024, 1100, 1101 and 1440px. It exposed the dormant Project back-link underline. After correction all nine populated detail rechecks matched. Two initial differences at 769px (Home element sampling and Projects viewport pixels) matched on a repeat with an additional 500ms settling interval. Retained the initial results alongside the rechecks.

The existing approved Privacy suite stopped at its renderer guard on desktop, tablet and mobile. Installed Edge is 158.0.4370.61 and the suite requires 158.0.4370.33. The same-renderer local comparisons are separate evidence. The approved snapshots and guard are intact.

The final outage matrix matched all 132 original screenshots byte-for-byte and all 132 element-geometry/style records. It covered the same 12 route families at 390, 480, 481, 700, 701, 768, 769, 1024, 1100, 1101 and 1440px. The original checkout baseline and the final candidate both used the normal frontend build directory for this matrix and for CSS accounting.
