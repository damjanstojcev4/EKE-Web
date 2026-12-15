# Phase 11 — Desktop Header

## Scope and implementation

Local `staging` at `f4c9f31e`. The starting tree contained the Phase 9 and 10 frontend changes, News work and Contact email drafts. The complete starting inventory is in `.tmp/phase11/initial-status.txt`. Phase 11 changes three source files and this handoff.

- `Frontend/ece-website/src/components/layout/Header.tsx` owns the fixed glass Header, skip link, logo geometry, desktop navigation, active marker, CTA and inclusive 700px Header layout. `HomeLogo` supplies identical artwork to the Header and dialog, whose mobile artwork overrides still apply. The `header` class remains a hook for the existing project-detail measurement script.
- `Frontend/ece-website/src/app/globals.css` drops the desktop rules listed below. The shared `--u` unit still drives fluid geometry. The Phase 9 base focus outline and Phase 10 Arrow component still apply.
- `Frontend/ece-website/src/app/opportunities/page.tsx` drops the descendant CTA color override. The Header gives its CTA the brand-blue foreground when its link has `aria-current="page"`.
- The Header keeps its fixed stacking level of 50 and the skip link 100. Desktop navigation disappears at 700px inclusive. The extra Projects and CTA margin starts at 701px. The desktop interaction selector keeps hover, active and keyboard focus on the parent link, including hover over the CTA arrow. Arbitrary dimensions express the existing fluid artwork and Header design coordinates. The global palette supplies the navy and blue.

## Selector inventory

Removed from global CSS, including repeated entries:

| Context | Exact selectors |
| --- | --- |
| Skip link | `.skip-link`, `.skip-link:focus` |
| Layout | `.header`, `.header nav` |
| Shared logo | `.logo`, `.logo > img`, `.logo > span`, `.logo > span > img:first-child`, `.logo > span > img:last-child` |
| CTA | `.nav-cta` (base dimensions and later width/justification rule) |
| Up to 700px | `.header`, `.header .logo`, `.header nav` |
| From 701px | `.header nav > a:nth-child(2)`, `.nav-cta` |
| Link interaction | `.header nav a:is(:hover, :active, :focus-visible) .nav-label` removed from the selector list |
| Current marker | `:is(.header nav, .mobile-nav) a[aria-current="page"]:not(.nav-cta) .nav-label::before` narrowed to its mobile branch |

The desktop navigation has no dedicated global styling. Its marker applies only to current About and Projects links. The dialog still uses `.nav-label`, `.mobile-nav a:is(:hover, :active, :focus-visible) .nav-label`, `.mobile-nav a[aria-current="page"]:not(.nav-cta) .nav-label::before`, `.mobile-nav a[aria-current="page"] .nav-label::before` and the contextual `.menu-dialog .mobile-nav a[aria-current="page"]:not(.nav-cta) .nav-label::before`. Retaining the mobile selector weights preserves their existing cascade. The dialog's `.menu-logo` rules retain control of its visibility and narrow-screen artwork. The menu toggle, dialog, feature links, social links, body overflow handling and native dialog events remain Phase 12 responsibilities.

## Measurement method

The Phase 10 PostCSS inventory counts declarations and comma-separated selector entries across authored source CSS. The desktop subset counts entire rules serving desktop layout, skip link, shared logo or desktop labels, once per rule. The inline-style count covers JSX style attributes across source TSX. Neither the original nor the migrated Header uses JSX style attributes. Its existing body overflow writes are interaction code. Header arbitrary utilities are distinct literal candidates containing arbitrary values or variants, including the responsive variants. Asset sizes measure actual files in the production export with Node gzip and Brotli defaults. Full asset-to-route maps are in `.tmp/phase11/{before,after}-metrics.json`.
