# Projects and Project Details — accepted staging checkpoint

Projects and Project Details are **functionally complete** following staging
acceptance on 28 November 2026. No additional application functionality is part
of finalization.

## Source and active releases

PR [#17](https://github.com/damjanstojcev4/EKE-Web/pull/17) contains the existing
static client shell, arbitrary persisted-slug links, optional-content handling,
and backend edit fixes. PR
[#18](https://github.com/damjanstojcev4/EKE-Web/pull/18) contains graceful Nginx
reload readiness and the native routing regression. Both are ancestors of
staging revision `dfe812505f616db2a2abaefdc355c7faf020d882`.

| Component | Active release |
|---|---|
| Frontend | `dfe812505f616db2a2abaefdc355c7faf020d882-46149877476-1` |
| Backend, retained | `8c2715c12306762d1fc7b3951a1a324ebc390d4c-44823056740-1` |

Activation reused the retained static export, verified against its original
same-run artifact. It installed the already committed
`deploy/staging/eke-staging-project-details.conf` in the existing staging HTTPS
server. There is no uncommitted application or routing implementation to recover.

The active backend supports all public detail fields and endpoints. Optional
date/grant clearing and cover/logo/PDF reference removal are implemented in source
but **not activated on the server**. These new admin controls require separate
backend activation before being considered operational. No backend activation is
needed to keep the accepted public pages working.

## Data integrity and activation

- The effective datasource is the existing absolute staging H2 path,
  `jdbc:h2:file:/srv/eke-staging-backend/data/mydb;IFEXISTS=TRUE`, with Hibernate
  `validate`.
- A fresh consistent closed-H2 backup includes the newer manually created records:
  **18 projects, 5 News records and all 40 uploads**. No older backup was restored.
  Backup files and diagnostic evidence remain restricted outside Git.
- Full table/column metadata and logical record fingerprints were recorded from
  the snapshot. The candidate backend started against an isolated copy in
  `validate` mode; every schema and record fingerprint matched after shutdown.
  Its copied uploads also matched. It was not activated on staging.
- The existing deployment lock covered backup, activation and acceptance.
  Activation switched only the frontend release and staging static routing.
  The single earlier backend stop/start was required for the consistent backup;
  frontend activation caused no additional restart. Final Git synchronization
  requires no backend restart or deployment.
- Live public API responses remained byte-identical across activation, and all
  40 upload hashes were preserved. All 36 project media references returned files
  matching the persisted uploads. Full private-record fingerprints are from the
  closed backup and isolated-copy comparison, not an additional live DB opening.
- PR #18 readiness passed two consecutive complete checks, comparing clean/query
  detail shells, listing/RSC, JavaScript/CSS and project APIs to the selected export.
  No rollback occurred on a single transient response.

## Browser acceptance

Test record: `TESTING PROJET`, UUID `104b774c-0925-46c3-9e33-9a65833bff7e`,
slug `project-104b774c-0925-46c3-9e33-9a65833bff7e`.

| Check | Result |
|---|---|
| Appears in Projects | Passed; persisted title and quick summary |
| Visible, enabled Project Details link | Passed |
| Click opens correct project | Passed |
| Persisted information | Description and Ongoing status render correctly |
| Cover image | Loaded on listing |
| Project logo | Separate persisted logo loaded on details |
| PDF | HTTP 200 and successful browser download; bytes match upload |
| Empty optional fields | Missing facts omitted without rendering failure |
| Direct navigation and refresh | Passed, including both trailing-slash forms |
| Back to Projects | Passed |
| Mobile, tablet and desktop | Listing/details checked at 390, 768 and 1440px; no horizontal overflow |
| Existing projects | All 17 older listing links opened their correct details |
| Long title | Wraps without overlapping the facts |

A pre-switch browser document reported a chunk-load error during release
replacement. Reload recovered; a clean session passed with zero console errors.
Existing visual baselines and thresholds were not changed.

## Regression verification and limits

All 18 public project slug APIs and detail shells returned 200. The manually
published `Test` News item appears in the public listing; News/homepage APIs work.
Training shows the correct empty state. Contact renders and required-field
validation works. Login renders, CSRF returns 200, and unauthenticated identity
requests return 401. Restricted registration/messages/H2 routes remain blocked.

Successful admin login, project creation/management, and News creation/publication
were manually accepted by the user. They were not repeated through live CMS
mutations during activation or finalization. Contact delivery was not submitted.
The backend release remains unchanged.

Production remains operational and unchanged. The homepage and Projects API
return 200; homepage bytes, backend process and nonstaging Nginx configuration
matched the activation baseline. No production deployment or modification occurred.

## Validation and synchronization

The finalization commit changes only this report and the focused runbook. Fresh
local validation passed ESLint, TypeScript, the Next.js static build, all four SEO
tests, metadata/export validation across 14 pages, and all 23 browser integration
tests. Sandbox restrictions required authorized retries of the build and browser
suite; no source or test changes were needed.

The unchanged native Nginx 1.26.3 harness was verified against repository bytes
(normalizing Windows line endings). It reproduced the old-worker 404 window and
passed readiness at attempt four using the accepted export and existing public
staging API, through a disposable Unix socket. Windows deployment guard tests
passed; Linux-only activation/rollback fixtures run in GitHub CI. GitHub's
existing workflow also checks the backend and real Spring Boot/H2 lifecycle.
Generated output, credentials, environment files, uploads, database snapshots,
backups and detailed diagnostic evidence are excluded from the commit.

The local staging worktree is fast-forwarded through the two merged PRs before
the documentation commit. No excluded Opportunities commit is integrated, and
unrelated dirty worktrees are preserved. The existing staging deployment gate is
temporarily paused for synchronization, allowing CI while skipping deployment;
its prior value is restored after the checks finish. Active release IDs therefore
remain at the accepted revisions even though staging advances by documentation.

## Frontend-only rollback boundary

No rollback was needed. If separately required, hold the existing deployment lock,
atomically restore the retained frontend release
`4e7559453b29d7312cc5f40595f67fc7787c5d54-45980412843-1`, and restore the saved staging
Nginx configuration from the activation evidence. Remove only the newly added
fallback include/snippet if restoring that pre-activation configuration. Validate
with `nginx -t`, reload gracefully, and verify the selected release marker,
homepage and backend project API using bounded readiness.

Keep the backend release pointer, H2 and uploads untouched. Never restore an older
database as part of frontend rollback. The old frontend's clean-URL limitation
returns when its fallback is removed.

## Deferred technical debt

- Separately activate the implemented optional-field clearing/media-detachment
  backend fixes after the required safety review. No schema migration is involved.
- The earlier database regression's original cause remains unidentified. The
  accepted frontend-only transition avoids switching backend code or replacing data.
- Static detail shells have generic metadata; client not-found states normally
  retain HTTP 200 while the API returns 404.
- Historical pinned pixel parity remains unverified because the original approved
  browser binary was unavailable. No baseline or threshold was relaxed.
