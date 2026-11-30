# Training assets and registration status — 30 November 2026

This report records the initial implementation at `b0705de8`. For the subsequent glass-effect correction, Open label and latest test-session investigation, see [the follow-up report](TRAINING_GLASS_FOLLOWUP.md). Initial asset hashes and screenshots below are preserved as checkpoint evidence.

The twelve supplied assets are integrated. Open registration uses `#212C5D` / `#00E2BC`; Closed uses `#212C5D` / `#FE6464`. The reported staging session is correctly Closed: its deadline expired **17.516428 seconds before it was created**. No registration rule, live record, schema, server configuration or backend runtime code was changed.

## Asset integration

All destinations below are relative to `Frontend/ece-website/public/assets/training-page/`. Originals remain in Downloads. [The asset manifest](training-assets-status/assets.json) records SHA-256 hashes and verifies every original, repository copy and production-export copy is byte-identical. A directory-local `.gitattributes` disables line-ending conversion for the five new SVGs so their bytes remain intact across platforms; existing assets are unaffected.

| Original filename | New filename | Position / component reference |
|---|---|---|
| `1st-right-img.webp` | `sport-wellbeing.webp` | Areas row 1 right; `trainingThemes.sport.image` |
| `2nd-left-img.webp` | `technology.webp` | Areas row 2 left; `trainingThemes.technology.image` |
| `2nd-left-svg.svg` | `technology.svg` | Same banner; `trainingThemes.technology.illustration` |
| `2nd-right-img.webp` | `environment.webp` | Areas row 2 right; `trainingThemes.environment.image` |
| `2nd-right-svg.svg` | `environment.svg` | Same banner; `trainingThemes.environment.illustration` |
| `3rd-left-img.webp` | `prison-education.webp` | Areas row 3 left; `trainingThemes.correctional.image` |
| `3rd-left-svg.svg` | `prison-education.svg` | Same banner; `trainingThemes.correctional.illustration` |
| `3rd-right-img.webp` | `specialized-learning.webp` | Areas row 3 right; `trainingThemes.specialized.image` |
| `3rd-right-svg.svg` | `specialized-learning.svg` | Same banner; `trainingThemes.specialized.illustration` |
| `left-last-img.webp` | `tailor-made.webp` | Last row left; explicit `ThemeBanner` props |
| `last-left-svg.svg` | `tailor-made.svg` | Same banner; explicit `ThemeBanner` props |
| `Rectangle 191.webp` | `non-formal-education.webp` | Second card in “Our training approach”, immediately above the areas; `TrainingPage` |

`TrainingPage` renders all area banners through `ThemeBanner`. The reference confirms the upper replacement is the sticky-note educator photograph, not the network hero. The first Inclusion banner and the Sport illustration retain their original assets. No old asset was removed: the original research photo and Inclusion photo/illustration still have active consumers. `Training.png` is a reference only and is absent from public/export assets. No application code references a Windows path.

## Frontend implementation and design review

- `src/app/training/page.tsx`: adds per-banner photographs, integrates the upper photograph, and reserves the illustration frame. Existing desktop banner geometry remains 628 × 194 design units: 413 × 194 illustration and 215 × 149 photograph, centered vertically. Photos retain `object-cover` and the existing right-side corner radii. The upper photograph retains its 655 × 248 intrinsic size and existing responsive crop.
- The new SVGs contain the icon/circle without the old raster's full gradient band. A Tailwind gradient supplies the missing band behind them. The Environment SVG has a 413 × 230 viewport, including unused bottom space; a top-aligned 413 × 194 frame crops that extra space while preserving its 194-unit circle. Supplied files are unmodified.
- `src/data/training.mock.ts` and `src/types/training.ts`: add the static theme photograph field and map the new files. Live sessions continue to come from the CMS API. No training records or availability values were added to application fixtures/data.
- `src/components/SessionListings.tsx`: shares one Training action class list between the registration anchor and non-actionable status span. Matching navy/turquoise tokens are reused; Closed uses `text-[#FE6464]!`. Existing Open dimensions, typography, padding and radius are retained; Closed now receives the same reference-style button box. Open with no URL stays a non-actionable green “Link not supplied” span. Upcoming retains a non-actionable status presentation.
- The existing “Register” action label and destination are retained. Closed remains a span, with explicit CLOSED text and no link. Hover, focus and mouse-active colors have no overriding rules; browser tests verify initial, hover and focus colors and a visible keyboard outline.
- Existing grids, spacing, headings, copy, breakpoints, footer and CMS fields are retained. Areas remain two columns above 700px and stack in source order below that boundary. Existing 1100px tablet adaptations remain. No authored CSS declarations were added or removed; the small Training compatibility stylesheet and shared tokens are untouched. Only Tailwind utilities were added/changed. No dependencies were added.

The desktop composition was reviewed against `Training.png`, and all seven requested widths were captured. These changes intentionally replace the repeated placeholder media and status appearance. Existing content differences from the reference were preserved: the current hero says “Building Skills”, the prison-related area is labeled “Correctional Education”, and sessions display actual CMS data rather than the reference's six static examples. This is not a pixel-identical replacement of the complete reference document.

### Screenshots

Each width has a full Training page and a separate areas capture in [the screenshots directory](training-assets-status/screenshots/). Open/Closed examples in these screenshots are controlled test API responses, not live database edits. These captures use installed Edge 158.0.4370.45; the historical comparisons below separately use their original pinned Edge 158.0.4370.33 and GPU profile.

| Width | Full page | Training areas |
|---|---|---|
| 1920 | [Screenshot](training-assets-status/screenshots/training-1920.png) | [Areas](training-assets-status/screenshots/areas-1920.png) |
| 1440 | [Screenshot](training-assets-status/screenshots/training-1440.png) | [Areas](training-assets-status/screenshots/areas-1440.png) |
| 1280 | [Screenshot](training-assets-status/screenshots/training-1280.png) | [Areas](training-assets-status/screenshots/areas-1280.png) |
| 1024 | [Screenshot](training-assets-status/screenshots/training-1024.png) | [Areas](training-assets-status/screenshots/areas-1024.png) |
| 768 | [Screenshot](training-assets-status/screenshots/training-768.png) | [Areas](training-assets-status/screenshots/areas-768.png) |
| 390 | [Screenshot](training-assets-status/screenshots/training-390.png) | [Areas](training-assets-status/screenshots/areas-390.png) |
| 375 | [Screenshot](training-assets-status/screenshots/training-375.png) | [Areas](training-assets-status/screenshots/areas-375.png) |

## Backend and admin investigation

### Actual affected record

Read-only `GET https://preview.ekebitola.org/api/training/sessions` returned HTTP 200 and `Cache-Control: no-store`. The [full public response](training-assets-status/staging-api.json) and [HTTP headers](training-assets-status/staging-api-headers.txt) are retained. The evidence response was read at 21:02:22 UTC / 22:02:22 Skopje on November 30.

| Field | Persisted/entity value returned by staging | Europe/Skopje equivalent |
|---|---|---|
| `id` / `slug` | `1` / `test-training` | — |
| `title` | `Testing Training Sesions` | — |
| `published` / `availability` | `true` / `OPEN` | — |
| `startDate` | `2026-11-30` | Date only |
| `endDate` | `2026-12-07` | Date only |
| `opensAt` | `2026-11-30T20:30:59Z` | November 30, 21:30:59 |
| `registrationDeadline` | `2026-11-30T20:31:48Z` | November 30, 21:31:48 |
| `createdAt` / `updatedAt` | `2026-11-30T20:32:05.516428Z` | November 30, 21:32:05.516428 |
| calculated `lifecycle` | `CLOSED` | Correct: deadline already expired |

The registration window was only 49 seconds long and ended before creation. Today's start date did not close it. This is a configuration issue in the saved registration window, not an application status bug. A future deadline would allow the existing OPEN configuration to remain open while the other conditions hold. No deadline or other live value was changed as a workaround.

### Traced flow and rules

1. `SessionAdmin.edit()` initializes new records to `published=false`, `availability=OPEN`. `startDate`/`endDate` use date inputs; `opensAt`/`registrationDeadline` use `datetime-local` with seconds. The admin explicitly explains that expired deadlines close registration even when availability is OPEN.
2. `SessionAdmin.save()` submits the selected publication and availability values, sends dates unchanged, and uses `publicationInstant()` to convert browser-local date-times into ISO UTC instants. Its inverse restores browser-local editor values. A new browser regression checks that November 30 at 23:59:59 Skopje submits `2026-11-30T22:59:59.000Z`.
3. `TrainingSessionRequest` binds dates to `LocalDate` and timed fields to `Instant`. `TrainingSessionService.save()` validates the date order, opening/deadline order, and explicit availability; it persists the fields through `TrainingSessionRepository.saveAndFlush()`. Missing/invalid availability is rejected rather than silently defaulted by the backend. Neither the service nor database resets a valid admin choice.
4. `training_sessions` stores publication/availability, separate DATE start/end fields, and TIMESTAMP WITH TIME ZONE opening/deadline fields. It does not store `lifecycle`. The public controller returns published repository entities directly, ordered by deadline and id, and disables caching. Thus the response exposes the actual persisted configuration plus the entity's calculated status.
5. `TrainingSession.getLifecycle()` returns UNPUBLISHED first. It then returns CLOSED for manual closure, `now >= registrationDeadline`, or an `endDate` strictly before today's date in Europe/Skopje. It returns UPCOMING for manual upcoming status or `now < opensAt`; otherwise OPEN. Start date equality is not a closure condition. Deadlines compare full instants; expiration by end date compares local dates. An end date equal to today remains valid until the next Skopje day.
6. The public page fetches `/training/sessions`. Existing `sessionLifecycle()` mirrors these rules and updates its time every second, retaining transitions without reload. It does not simply test the start date or rely on stale mock data. `deadlineLabel()` controls countdown copy; the action requires OPEN and a valid supplied URL. Backend/frontend agreement is covered by fixed-clock boundary fixtures and real API integration tests. Existing duplicated client calculation was left intact because it is established behavior and did not cause this incident.

There is no capacity, booking-count or maximum-capacity field in this entity/DTO/service; capacity closure is unsupported and was not invented. Legacy records without optional opening/deadline/end dates keep their existing behavior. A past start date alone does not close a record without an applicable deadline/end-date/manual rule.

Read-only SSH checks found the staging host timezone `Etc/UTC`, NTP synchronized and the backend active. UTC host time is compatible with stored Instants; end-date expiry explicitly selects Europe/Skopje. Winter is UTC+1 and summer UTC+2; deterministic tests cover both midnight offsets. The initial probe of an assumed loopback port 8081 was refused; the actual public HTTPS API succeeded. No configuration was changed to make that probe work.

The original browser request body is not recoverable from the public GET. Payload behavior was established from current source and a local browser interception test. No independent SQL snapshot was opened against live H2: persisted field values were inspected through the repository-backed public entity response, avoiding a second database process or backend restart. No evidence suggests timezone corruption.

**Original and resulting status behavior are identical.** The smallest correct outcome is to preserve valid logic and explain the expired deadline. Backend changes consist only of five deterministic regression tests, including the exact affected record's timestamps; no backend deployment is required for this change.

## Validation

| Check | Result / evidence |
|---|---|
| Source/original/export asset hashes | PASS, 12/12; [manifest](training-assets-status/assets.json) |
| ESLint / TypeScript | PASS |
| Next.js production export | PASS, 18 generated routes; sandbox filesystem failure resolved by rerunning outside the sandbox |
| SEO unit tests / export verification | PASS, 4 tests and 14 public pages |
| Training browser tests | PASS, 10 new tests plus existing public registration test; seven widths, all assets decoded, no horizontal overflow, no page/console errors, correct colors/action semantics, empty state, missing URL, admin defaults/date payload |
| Backend `mvn.cmd -B -ntp verify` | PASS, 42 tests, zero failures/errors/skips; includes 5 new deterministic lifecycle tests and existing admin CRUD/API/security tests |
| Existing Privacy Policy visual suite | PASS, 3/3 at zero changed pixels, original Edge 158.0.4370.33 / Intel / GaneshGL profile |
| Unaffected Training sections vs fresh untouched staging export | PASS, 15/15 exact: hero, intro, first approach card, contact and footer at 1440/768/390 |
| Unrelated pages vs fresh staging export | Initial 19/21 exact; homepage had 568 pixels at 1440 and 10 at 768. Separate unchanged-source rechecks were 2/2 exact with zero threshold. [Initial result](training-assets-status/unchanged-comparison.json), [recheck](training-assets-status/homepage-recheck-comparison.json) |
| Historical Training matrix, 1440/390 | Expected nonzero comparison, 22/22 changed captures from intentional assets/status presentation; unchanged requests, fixtures and media hashes, zero console errors. [Raw result](training-assets-status/historical-training-comparison.json). No reference/threshold was updated |
| Disposable full-stack check | PASS, real Spring/H2/editor/API/browser flow for all four CMS modules, CSRF, public visibility, responsive Training rendering, and persistence after restart with schema validation; disposable database cleaned up |
| Final full browser suite (`npm test`) | PASS, 46 passed / 1 intentionally skipped opt-in Projects live test. The separate disposable full-stack check passed; the skipped test is not counted as a pass |

The historical Training pass/fail gate remains nonzero; a redesign is expected to differ from its old images. The separate `Training.png` review, seven-width captures and untouched-section control comparisons are the evidence for this change. Initial homepage raster discrepancies remain recorded, with exact rechecks rather than relaxed thresholds. Numeric CLS instrumentation was not added; intrinsic sizing is reserved and screenshots show no displaced/overlapping new media.

## Code, Git and handoff

Feature branch: `fix/training-page-assets-and-status`.

Worktree: `D:/eke-web/.worktrees/training-page`.

Base: latest fetched `origin/staging`, `fb9fe11f6d062eb4600fda848a6f79b88335daf4`. The final implementation commit is recorded in the final handoff. The original `D:/eke-web` worktree's unrelated modifications were preserved. Its local staging branch was four commits behind the fetched remote; it was not advanced through those edits. The isolated branch starts from the remote tip instead. `main`, production and live server configuration/data were not modified.

The implementation changes four frontend source files, adds twelve assets and their scoped Git attributes, two regression-test files, the independent comparison script, and this report/evidence. [The complete changed-file inventory](training-assets-status/changed-files.txt) includes every screenshot and evidence file. [Protected-source checks](training-assets-status/protected-source.json) verify unchanged status calculations, admin submission, SEO, shared CSS, compatibility CSS and dependency manifests.

No merge, push or deployment was performed. The final commit hash and clean feature-worktree status accompany the final chat handoff. After review, only a frontend deployment is necessary. Backend runtime code and database schema are unchanged.

The only action needed to make the existing staging record Open is an intentional administrator correction to its registration window, if that is desired. This was not performed. No unresolved business rule was introduced, and no capacity/deadline policy needs to be invented for this incident.
