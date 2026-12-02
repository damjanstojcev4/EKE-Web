# Training glass effect and Open label

The five supplied SVGs now use a frosted glass band matching the first Inclusion banner. The earlier flat CSS gradient is removed. Inside each SVG, the circle is blurred only through the horizontal band; its upper/lower edges and all original icon paths remain sharp. No rasterization, image replacement, dimension or layout change was introduced. The original Inclusion and Sport images remain unchanged.

The live registration link now reads **Open**. Every Training session control uses important `bg-brand-navy!` (`#212C5D`), including Open, Closed, Upcoming and the non-actionable missing-link state. Open text remains `#00E2BC`; Closed text remains `#FE6464`. Registration destinations, status calculations and non-actionable states are unchanged.

The registration tests and local full-stack script now look for Open. The historical visual runner accepts either Register or Open so it can still inspect both old-source controls and current source; the current integration tests require Open exactly. No visual threshold or historical screenshot was changed.

## Latest test remains Closed because its deadline expired

A fresh read of the staging public API returned this second record:

| Field | Value |
|---|---|
| id / slug | `2` / `test-last` |
| title | `Last training test open` |
| availability / lifecycle | `OPEN` / `CLOSED` |
| start / end date | `2026-11-30` / `2026-12-07` |
| opening | `2026-11-30T21:27:00Z` = **22:27:00 Skopje** |
| creation | `2026-11-30T21:27:04.903566Z` = **22:27:04.903566 Skopje** |
| registration deadline | `2026-11-30T21:27:31Z` = **22:27:31 Skopje** |

This record had approximately **26.1 seconds of registration remaining when created**. The deadline has elapsed. Availability OPEN permits registration within the configured window; it does not override its deadline. The December 7 end date does not extend registration past that deadline. To keep this test open, an administrator can clear the optional registration deadline or choose a future date/time. No live record or backend rule was changed to force it open.

## Validation and evidence

- Lint, TypeScript and production build passed.
- Five SVGs retain every original icon path and match the production export byte-for-byte; [current asset evidence](training-assets-status/glass-followup/assets.json). Earlier byte-identical-original hashes remain in the initial checkpoint report.
- Final browser suite: **46 passed, one opt-in Projects live test skipped**. Tests verify all four session control backgrounds, Open/Closed colors, the Open URL and non-actionable statuses across 1920, 1440, 1280, 1024, 768, 390 and 375px, with no browser console errors or horizontal overflow.
- Current screenshots: [desktop areas](training-assets-status/glass-followup/areas-1440.png), [mobile areas](training-assets-status/glass-followup/areas-390.png), [desktop page/statuses](training-assets-status/glass-followup/training-1440.png), [mobile page/statuses](training-assets-status/glass-followup/training-390.png). Test screenshots use controlled API responses with all four states; live data was not edited.
- Existing CSS, backend code, business rules and unrelated pages were preserved. This follow-up requires only frontend deployment.
