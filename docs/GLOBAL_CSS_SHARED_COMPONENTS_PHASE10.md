# Phase 10 — Shared component styling on staging

## Starting point

Local branch `staging` at `af1661dd` tracked `origin/staging`. The checkout already held the Phase 9 changes to 17 tracked frontend files, the untracked Phase 9 handoff and the three untracked `docs/contact-email*.n8n.html` files. Phase 10 builds on that working tree. Review the working tree with that starting point in mind.

## Component ownership and usage

- **Button** still renders a Next link and selects the same SVG for each combination of `light`, `outline` and `download`. The existing `compact` prop selects the compact size. Standard and compact dimensions live in `buttonSizes` in `src/components/ui.tsx`. The same utilities size native controls and links. Button owns its foreground, background, border, responsive size and interaction treatment. Focus outlines use the established accessible base rule. The component adds no animation.
- **Composition** uses `tailwind-merge` 3.7.0. The project used array joins and string concatenation. Those mechanisms leave conflicting utilities in the DOM and the Tailwind stylesheet determines which wins. The merge handles conflicting utilities in each matching variant, with consumer classes supplied last. Override a responsive default at the same breakpoint.
- **Stripe** accepts root `className` and first-segment `accentClassName`. About sets the positions of its two network stripes directly. Projects, Training and Project detail pass their dimensions to the stripe. PartnerSection accepts `stripeClassName`, with About and Projects requesting a full-width stripe. PartnerSection owns the shared partner dimensions and mobile breakpoint.
- **Arrow** maps each supported kind to literal dimension utilities. The SVG, rotation, offset and scaling remain editable in the component. Compact arrows use em dimensions. The original kind hooks still connect the scoped Homepage positioning and News layout rules. Divider retains its existing artwork and positioning hooks.
- **Native controls** retain their semantics. About document buttons remain focusable with `aria-disabled`, no activation handler, a descriptive label and status. Contact retains its PDF download, notice toggle, form submission and disabled state. Projects retains native pressed-state filters, pagination and link destinations. SessionListings owns the registration link’s grid placement and only reserves the extra bottom padding when a direct link is present. Its status spans retain their colors.

```tsx
<Button light compact href="/contact">Contact us</Button>
<PartnerSection stripeClassName="w-full ml-0" />
<Stripe className="mt-3 h-3" accentClassName="w-[60px]" />
```

### Consumers checked

| Owner | Consumers |
|---|---|
| Shared link Button | Home Hero, Expertise, News, Partnerships (including the PDF), Team, PartnerSection and Training. Home composition is also exposed through homepage-preview. |
| Shared button dimensions | About governance documents, Contact download, PartnerFormNotice, ContactForm, ProjectsList view-more and PublicProject link. ProjectCard detail links and both project filters have their own interaction styles. |
| Stripe | Home Hero and Partnerships, reusable PartnerSection on Home, About, Opportunities and Projects, About network, Projects hero and program, Training hero and PublicProject facts. |
| Arrow | Button, About documents, Contact download, Header navigation, Home Impact and Partnerships, News ArticleSidebar. Runtime kinds and down/compact combinations were inspected in addition to literal class usage. |
| Divider | Home Impact, News, Partnerships and Footer. |

Homepage-specific Hero, Expertise, Team and Partnerships selectors still place their children. News continues to set its article-sidebar arrow dimensions at its own breakpoint. Header and Footer layout remain scheduled work.

## Global selectors removed

Counts include repeated selector entries at different breakpoints or positions in the file.

| Selector | Entries |
|---|---:|
| `button.button` | 3 |
| `.button:not(:disabled):not([aria-disabled="true"]):is(:hover, :active, :focus-visible) .original-arrow img` | 1 |
| `:is(a, button):is(.button, .site-button):where(:not(.contact-cta, .session-action))` | 2 |
| `:is(a, button).contact-cta` | 1 |
| `.contact-cta .arrow-button` | 1 |
| `.contact-cta .arrow-button img` | 1 |
| `.partner > .stripe` | 2 |
| `.partner > .stripe span:first-child` | 2 |
| `.original-arrow` | 1 |
| `.original-arrow img` | 1 |
| `.arrow-button` | 1 |
| `.arrow-down` | 1 |
| `.arrow-down img` | 1 |
| `.arrow-impact` | 1 |
| `.arrow-service` | 1 |
| `.arrow-nav` | 2 |
| `:is(a, button).session-action` | 1 |
| `:is(article, div):has(> .session-action)` | 1 |

The Projects, Project detail and Training modules also shed their Stripe positioning, width and segment overrides. About’s network and partner wrappers shed their descendant sizing utilities.

## Cascade and remaining important modifiers

29 JSX important markers were removed. About lost four, Contact and its components lost eight, shared UI lost five, SessionListings lost five, and Project card/list/detail lost seven. This includes removing the superseded first-card background and foreground rules in Training. The 11 retained occurrences have these owners:

| Owner | Count | Conflict and follow-up |
|---|---:|---|
| About Footer | 4 | The unlayered `.footer` height and padding rules compete with page-specific desktop and mobile dimensions. Move these values to the Footer API in its migration. |
| Opportunities Header | 1 | The desktop `.nav-cta` foreground overrides the page’s blue CTA text. Address in the Header and mobile navigation phase. |
| Opportunities Footer | 2 | The base and responsive `.footer` rules compete with the page’s desktop and mobile height. Address in the Footer phase. |
| ContactForm, PartnerFormNotice, ProjectsList view-more | 4 | The unlayered `body button:where(:not(:disabled):not([aria-disabled="true"])):is(:hover, :active, :focus-visible)` colors enabled native buttons blue. These controls need navy text over the blue interaction background. Contact has one grouped state per control, Projects has separate hover and keyboard-focus utilities. Revisit the global default after Header/navigation and the remaining native-button consumers have been audited. |

## CSS accounting

Counts use PostCSS across `src`, comma-separated global selector entries, on-disk global stylesheet bytes and important utility tokens in TSX. The text token “together!” is prose.

| Metric | Before | After |
|---|---:|---:|
| Authored CSS declarations | 2,378 | 2,276 |
| Global declarations | 1,377 | 1,288 |
| Global selector entries | 488 | 464 |
| Global stylesheet bytes | 55,909 | 52,052 |
| Authored important declarations | 96 | 93 |
| Global important declarations | 93 | 90 |
| JSX important modifiers | 40 | 11 |
| Unique exported CSS assets | 10 | 10 |

Route figures below sum unique stylesheet links per exported HTML document. Each asset is compressed independently with Node zlib defaults. Values are raw / gzip / Brotli bytes. CSS size measurements cover stylesheets only.




| Route | Before | After |
|---|---:|---:|
| 404.html, Home, 404, about, homepage-preview, news, opportunities, _not-found | 203118 / 32532 / 24788 | 199550 / 32101 / 24352 |
| admin | 219595 / 36565 / 28299 | 216027 / 36134 / 27863 |
| contact | 203449 / 32720 / 24924 | 199881 / 32289 / 24488 |
| login | 208037 / 34129 / 26094 | 204469 / 33698 / 25658 |
| privacy-policy | 203477 / 32771 / 24984 | 199909 / 32340 / 24548 |
| projects | 207640 / 33532 / 25628 | 203686 / 33018 / 25128 |
| training | 203624 / 32831 / 25028 | 199848 / 32333 / 24551 |
| news/unavailable | 204183 / 32909 / 25091 | 200615 / 32478 / 24655 |
| projects/details, projects/unavailable | 205120 / 33211 / 25322 | 201471 / 32747 / 24862 |
| All unique assets | 233299 / 40944 / 31854 | 229056 / 40330 / 31289 |

## Verification

- The fresh baseline used the Phase 9 working-tree export already present at the start. Its route stylesheet sizes match the Phase 9 handoff. The before and review matrices used Edge 158.0.4370.61, device scale factor 1, reduced motion and 800px viewport height. Screenshots cover the viewport. Recorded rectangles and computed styles also include visible-layout elements below the viewport.
- The populated fixture matrix covers Home, About, Opportunities, Training, News, Projects, Contact, Privacy, both public detail shells, Login and the unauthenticated Admin entry at 390, 700, 701, 768, 769, 1024, 1100, 1101 and 1440px.
- The outage matrix uses a controlled HTTP 503 and the retained Phase 9 outage screenshots and element data. Existing Playwright fixtures exercise populated, empty and failed API responses, including failed Contact submission and successful retry paths.
- ESLint, standalone TypeScript, the production build and static export, four SEO unit tests and SEO verification of 14 staging pages passed. The standard Playwright suite passed 46 cases. The live authenticated Spring Boot lifecycle test was skipped under its existing opt-in configuration.
- The separate approved Privacy visual suite stopped at the renderer guard on desktop, tablet and mobile. The installed Edge version is 158.0.4370.61. The guard requires 158.0.4370.33. The pinned references and guard are preserved.
- Evidence and scripts are in the local ignored directory `.tmp/phase10`. Prefixes `before-` and `review-` identify the before and final captures. Intermediate captures retain the Contact line-height and border-channel differences found during the refactor.

The next phase is Header and mobile navigation. The local staging work is left for review.

### Final comparison results

The populated matrix matched all 108 element records and 107 of 108 screenshots on the first pass. Projects at 768px matched byte-for-byte on a repeat with 600 ms of additional settling time. All eight pointer and keyboard records matched. The separate component probe matched computed values and link destinations for 96 controls across Home, homepage-preview, About, Contact and Projects at 390, 820 and 1440px. It also checked About’s disabled document controls and Projects pagination and filter activation with the keyboard.

The controlled outage matched 59 of 60 screenshots and 59 of 60 element records against the retained Phase 9 captures. The Contact 1024px screenshot and 1440px submit-row record differed against that older reference. The fresh Phase 10 Contact capture at 1024px matched on the final repeat, and the fresh 1440px submit-row geometry matched. The historical outage differences remain recorded.
