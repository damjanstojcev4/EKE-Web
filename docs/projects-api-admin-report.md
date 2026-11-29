# Projects API, Admin and public details — final QA report

Date: 2026-11-29. Work remains local and uncommitted. No deployment, merge, production data access, or staging changes were performed.

## 1. Initial findings

The complete pre-implementation comparison table and field-to-source mapping are in [projects-api-admin-audit.md](projects-api-admin-audit.md).

Most requested data already had nullable columns, DTO mappings, multipart endpoints and public rendering. Confirmed gaps were missing required-date/section validation, a duplicate mandatory quick summary and budget, raw JSON editors instead of named content and logo controls, no eight-logo limit, the Completed label, summary-photo precedence, empty download presentation, unstyled dynamic body blocks, and attachment response headers. Existing upload checks accepted disguised bytes if their filename and MIME type matched.

## 2. Implemented backend behavior

- Create/update validate the effective project: nonblank title, Summary, Background, Objectives and Implementation, plus Start Date. End Date remains optional and cannot precede Start Date. Invalid date strings return HTTP 400.
- Optional legacy `budget` and `quickSummary` no longer have to be submitted. Their saved values are preserved when omitted on update.
- Background, Objectives and Implementation use existing `contentJson` storage. Named request properties merge into the existing blocks. Unchanged rich text and other legacy blocks remain intact. These three specified properties are also returned directly in project DTOs.
- Status accepts Ongoing/Completed and the existing ON_GOING/PAST wire values. Stored and returned enum values remain ON_GOING/PAST for compatibility. No additional status was introduced.
- Partner-logo references are limited to eight, with order preserved by the existing JSON array. Existing managed uploads supply the URLs. Empty arrays remove all logo associations; replacing/reordering the array updates the saved project.
- Project uploads retain the existing extension, MIME, size and managed-storage restrictions and add image/header checks and PDF signature checks. All submitted files and project data are checked before file storage begins. Existing authentication and CSRF protections were not changed.
- Summary Photo and PDF replacement/removal reuse existing multipart fields and removal flags. Removal detaches references; it intentionally does not delete potentially shared or legacy files.
- Omitted legacy partner-name parameters now preserve existing names. Explicit empty values can clear them.
- Existing public PDF URLs now return `application/pdf`, explicit attachment filenames, no-store caching and bounded filesystem paths. Missing files return 404. This avoids Spring's fallback `f.txt` attachment filename.

## 3. Database/schema

No new columns, migrations, destructive updates or data backfills are required. The existing project-details migration already defines all necessary metadata and JSON columns. Legacy records remain readable even when they lack newly required content; an administrator must supply missing required information when next saving them. No content was invented to backfill those records.

Both existing migration regression tests passed, including repeated project migration and legacy schema/data checks. A target environment must already have the repository's existing `003-project-details.sql` schema; this task does not apply that migration remotely.

## 4. API contract

URLs remain unchanged. Deployment infrastructure already proxies `/api/uploads/pdf/...` to Spring.

| Operation | Contract |
|---|---|
| Create | `POST /api/projects`, multipart |
| Update | `PUT /api/projects/{uuid}`, multipart |
| Details | Existing `/api/projects/get/{uuid}` and `/api/projects/slug/{slug}` |
| Supporting upload | Existing `POST /api/projects/media`, multipart `file`; returns managed `url` |
| PDF download | Existing `GET /api/uploads/pdf/{filename}`, now with explicit attachment headers |

Minimum create fields: `title`, `startDate` (YYYY-MM-DD), `description` (Summary), `background`, `objectives`, `implementation`. Legacy clients may instead supply the required named sections using supported `contentJson` blocks. Status defaults to Ongoing. Grant remains optional `grantValue`/`currency`; countries and topics retain comma-separated text.

Single image/PDF multipart fields remain `image` and `pdf`. Existing flags remain `removeImage`, `removePdf` and `clearGrantValue`. Logos use `partnerMediaJson`, an ordered array of managed image references with the pre-existing `name`, `alt` and `url` shape; name/alt may be empty and are not additional required project fields. The Admin creates these references automatically.

For update compatibility, omitted section/date metadata may retain valid saved values. Explicit blank required values fail validation. Optional text can be cleared with an empty string, End Date with an empty value, and logo references with `[]`. New direct response properties are `background`, `objectives` and `implementation`; existing response properties are retained.

## 5. Admin changes

The existing dashboard, styling and form layout are retained. The Projects form exposes the specified fields, with Ongoing/Completed options, required markers and blank/date validation. It has named textareas for the three content sections, optional multi-country/topic inputs following existing comma-separated conventions, and an optional grant/currency pair.

Partner controls upload multiple files, preview existing logos, replace/remove individual images, reorder them, show the count and reject more than eight. Controls reuse existing Admin button/upload styling. Saving/navigation is disabled during uploads. Successful uploads remain in the draft if a later upload fails. Failed project saves retain field values and selected attachments for retry.

Summary Photo and PDF show saved attachments and support replacement and removal. The form no longer exposes unrelated legacy project metadata such as raw resource JSON, a separate project-logo field, or a duplicate required quick summary/budget. Existing saved metadata is preserved in the payload/storage. No unrelated Admin behavior or authentication code was changed.

## 6. Public details changes

The supplied Project Details image was inspected. Existing artwork, page structure, responsive breakpoints, Summary, content body, Partners and Download areas remain. The dynamic content blocks now use the existing design's blue headings, dividers, readable body text and desktop columns, which collapse on mobile.

Completed reflects the persisted PAST enum; Start/End Date share the existing dates fact cell. Missing End Date is hidden. Summary uses the actual summary-photo media URL; legacy extra logo data remains stored but does not override that field. Optional facts are filtered, topic blanks/duplicates are removed, image tiles fit uploaded logos, and the partner grid stays in the intended content column. The download panel is hidden when no attachment or legacy resource exists. Existing website URL sanitization remains in use.

## 7. Verification and failures resolved

| Check | Final result |
|---|---|
| Backend regression suite | **28 passed**, 0 failures/errors/skips across six test classes |
| New Projects API suite | **12 passed**; included above |
| Backend JAR packaging | Passed |
| Browser suite | **21 passed**, 0 failures; 21.6 seconds on the final run |
| TypeScript | Passed (`npm run typecheck` and production build checks) |
| ESLint | Passed (`npm run lint`) |
| Frontend production build/static export | Passed (`npm run build`) |
| Diff whitespace validation | Passed (`git diff --check`) |

Backend tests cover required-only/all-optional records; missing and whitespace-only required fields; nullable/invalid/reversed dates; both statuses and invalid-status rejection; persisted updates; grant clearing; legacy readability/rich-block preservation; image/PDF upload, byte retrieval, replacement and detachment; one through eight logos, order/replacement/removal and ninth-logo rejection; invalid/oversize uploads; unauthorized uploads; and existing authentication/migration regressions.

The browser suite covers Admin creation/edit/reopening, required validation, optional blanks, save/upload failure retention and retry, image/PDF previews and removal, eight-logo controls and order, API failure states, and public optional content. Public layout checks passed at 1920, 1024 and 390 pixels with no horizontal overflow. Screenshot capture uses reduced-motion preference so off-screen reveal animations do not conceal text; shared animation code is unchanged.

The **real browser lifecycle test used the built frontend, an actual local Spring Boot JAR, cookie authentication/CSRF, an isolated in-memory H2 database and separate test upload directory**. It created a required-only project, reopened it, saved every optional field with eight uploaded logos, verified returned data, loaded all nine uploaded images, downloaded and checked actual PDF bytes and a `.pdf` filename, replaced the photo/PDF/logo, reordered logos, removed media and End Date, checked the public result, and deleted its test project. It also checked the mobile Admin and public layouts at 390 pixels. Other UI failure cases use mocked responses deliberately; backend validation is independently covered by the API tests.

Intermediate issues were resolved: Windows sandbox restrictions blocked the JVM attach pipe, generated build output and loopback test networking, so those commands were rerun with approval. One JAR packaging attempt failed because the running QA server held the JAR open; stopping it and rerunning packaging succeeded. Early browser tests had incorrect selectors for navigation counts, populated textarea labels and normalized URLs, plus an upload-retry timing race. Mocked download navigation bypassed the fixture route, so mocked-page tests verify the download action while the real-backend test verifies bytes and filename. All final checks above pass.

Screenshot evidence (generated local artifacts, not production content):

- `Frontend/ece-website/test-results/project-complete-1920.png`
- `Frontend/ece-website/test-results/project-complete-1024.png`
- `Frontend/ece-website/test-results/project-complete-390.png`
- `Frontend/ece-website/test-results/project-live-desktop.png`
- `Frontend/ece-website/test-results/project-live-mobile.png`
- `Frontend/ece-website/test-results/project-admin-mobile.png`

The image fixtures are intentionally tiny test images, so the preview tiles appear plain. Desktop/mobile screenshots were inspected against the supplied reference structure; no claim of a pixel-identical reference comparison is made.

## 8. Remaining blockers / verification limits

No implementation blockers or field decisions remain. Staging and production were intentionally not accessed or verified. Their runtime data, filesystem permissions and reverse-proxy behavior still require normal deployment smoke testing after explicit approval. The isolated local QA backend was stopped after verification.

## 9. Files modified or added

Backend paths are relative to `Backend/ece-website/`:

| File | Change |
|---|---|
| `src/main/java/com/ece/ece_website/controller/ProjectController.java` | Project validation, optional legacy parameters, logo limit, upload checks |
| `src/main/java/com/ece/ece_website/controller/ProjectPdfController.java` | Existing PDF URL download headers and bounded paths |
| `src/main/java/com/ece/ece_website/dto/ProjectDetailsRequest.java` | Three specified named content inputs |
| `src/main/java/com/ece/ece_website/dto/ProjectResponseDTO.java` | Named content response getters |
| `src/main/java/com/ece/ece_website/service/ProjectContent.java` | Existing block extraction/merge/required validation |
| `src/main/java/com/ece/ece_website/service/ProjectUploadValidation.java` | Project file-content checks |
| `src/test/java/com/ece/ece_website/ProjectApiTests.java` | Projects lifecycle/validation/media regression suite |
| `src/test/java/com/ece/ece_website/FullIntegrationApiTests.java` | Update only the project fixture for the required-field contract |

Frontend paths are relative to `Frontend/ece-website/`:

| File | Change |
|---|---|
| `src/app/admin/AdminDashboard.tsx` | Specified Projects fields and integrations |
| `src/app/admin/ProjectLogos.tsx` | Logo upload/preview/reorder/replace/remove controls |
| `src/lib/api/projects.ts` | Named content response types |
| `src/components/project-details/PublicProject.tsx` | Public field/media/optional-state mappings |
| `src/components/project-details/project-detail.module.css` | Scoped body and uploaded-logo presentation |
| `tests/project-details.spec.ts` | Public fields, optional data and responsive checks |
| `tests/projects-admin.spec.ts` | Admin form/media/failure scenarios |
| `tests/projects-live.spec.ts` | Opt-in actual local backend lifecycle |

Documentation: `docs/projects-api-admin-audit.md` and this report. Generated builds, test reports, screenshots and disposable QA runtime files are ignored artifacts rather than source changes.

## 10. Deployment requirements

No deployment was performed or approved. After approval, build/release the backend JAR and frontend static export together using the existing deployment process, preserve the existing database and uploads, restart the backend, and smoke-test authenticated project save, anonymous details/media retrieval and PDF download. No new environment variables, storage system, database migration, public URL or proxy route is required by this change.

To repeat real browser QA, start a disposable loopback backend with in-memory H2, schema creation, isolated working/upload directory and a test-only bootstrap administrator. Set the frontend test process's `API_PROXY_TARGET` to that loopback backend and `PROJECTS_LIVE_QA=1`, plus `PROJECTS_QA_USERNAME` and `PROJECTS_QA_PASSWORD`. Run the five browser test files listed above through Playwright. The live test is skipped without the opt-in flag. Never point this write test at production data.
