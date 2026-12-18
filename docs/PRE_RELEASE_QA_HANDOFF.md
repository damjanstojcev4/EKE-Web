# EKE pre-release QA handoff

**December 15, 2026 · Production release BLOCKED**

The release gates are a verified production backup and restore, schema and media checks on separate production-derived copies, and confirmation that the meeting operator can sign in to the intended demo environment as a permanent SUPER_ADMIN. The local QA evidence below applies to disposable fixtures. Server inspection was read-only. No client accounts were created.

## Environment and architecture

| Environment | Observed configuration |
| --- | --- |
| Working tree | `staging` at `965676cac3f5e2d5c11cc501b9fafdc3ca04f7c3`, equal to the local `origin/staging` reference. Frontend and documentation edits predated this audit. Frontend checks use the current working tree. |
| Automated QA | Java 21, Spring Boot, Spring Security and JPA repositories over named in-memory H2 databases. Browser integration uses a separate temporary file-backed H2 database, uploads and loopback listeners. |
| Staging | Running `eke-staging-backend.service` as `eke-staging-backend`, on loopback 18081. Open H2 file `/srv/eke-staging-backend/data/mydb.mv.db`. Release JAR name contains the checked revision. External environment file `/etc/eke-staging/backend.env`. |
| Production | Running `eke-production-backend.service` as root, with working directory `/root/eke` and JAR `/root/eke/app.jar`. Open H2 file `/root/eke/data/mydb.mv.db`. Media under `/root/eke/uploads`. Unit declares optional `/etc/eke-production-backend.env`. The production Java process listens on port 8080. The production template's 18082 layout differs from the active deployment. |
| Reverse proxy | Production vhost is `ekebitola.org` and `www.ekebitola.org` in `/etc/nginx/nginx.conf`, including `/etc/nginx/default.d/eke.conf` with frontend root `/usr/share/nginx/html` and upstream `127.0.0.1:8080`. Staging uses `preview.ekebitola.org`, frontend root `/srv/eke-staging/current` and upstream `127.0.0.1:18081`. |
| Storage | Both running JARs package H2 2.3.232. Production H2 and uploads are on ext4 on `/dev/sda1`. The observed block layout has no LVM layer. No approved, verified snapshot capability or current consistent production backup was available during QA. |

Next.js exports the Admin Panel and public site. The browser calls same-origin `/api`. Spring controllers use separate Admin, News, Project, Opportunity and Training repositories. Main application startup validates the schema. Numbered SQL in `deploy/staging/migrations` is applied offline by the operator in schema order. The deployment uses systemd, a staging nginx API allowlist, and environment-specific release scripts. Deployment templates and service metadata carry different levels of evidence.

The live staging nginx configuration declares routes for sign-in, password rotation, administrator management, all four content modules and project media. The legacy project title lookup is available in Spring. Staging's active allowlist has no matching arbitrary title route. Production nginx declares a general `/api/` proxy. HTTPS method, cookie and backend-authorization behavior on the deployed release candidate remains to be checked.

| Module | Implementation |
| --- | --- |
| Authentication and administrators | AuthController, AdminService, AuthService, JwtService, AdminRepository, ApplicationConfig, SecurityConfig, JwtAuthFilter |
| News | NewsController, NewsService, NewsRepository, draft, scheduled and immediate publication, cover and article media |
| Projects | ProjectController, ProjectService, ProjectRepository, ProjectContent, ProjectUploadValidation and ProjectPdfController, image, document and partner media |
| Opportunities | OpportunityController, OpportunityService, OpportunityRepository, publication and availability |
| Training | TrainingSessionController, TrainingSessionService, TrainingSessionRepository, publication and registration timing |
| Media | Project supporting upload route, News multipart forms, WebConfig upload resolver and ProjectPdfController. Media is managed through the content modules. |

## Authentication and permissions

The project owner reported passing four manual checks before the staging deployment review. The environment and account role for these checks were unspecified.

| Manual check | Owner-reported result |
| --- | --- |
| Administrator sign-in | Passed |
| Create a new user account through the Admin Panel | Passed |
| Sign in using the newly created account | Passed |
| Create a project through the Admin Panel | Passed |

| Action | Anonymous | Temporary-password account | ADMIN | SUPER_ADMIN |
| --- | --- | --- | --- | --- |
| Fetch CSRF token and log in | Allowed | Allowed | Allowed | Allowed |
| Read current identity and change own password | Denied | Allowed | Allowed | Allowed |
| Read public content | Allowed | Public view | Allowed | Allowed |
| Manage content and upload supported media | Denied | Denied | Allowed | Allowed |
| List, create, update, disable, reset or delete administrator accounts | Denied | Denied | Denied | Allowed for other accounts |
| Manage system configuration or secrets in the panel | No such panel capability | No such panel capability | No such panel capability | No such panel capability |
| Logout | Clears cookie | Revokes account sessions | Revokes account sessions | Revokes account sessions |

The source uses BCrypt and checks password length in UTF-8 bytes. It issues four-hour signed JWTs, checks the account's current version per request, and uses HttpOnly, SameSite Strict browser cookies with Secure enabled by default. Cookie-authenticated writes and login require CSRF. Login with a browser Origin omits the bearer token from the response. The application removed startup account creation and rejects the legacy default credential pair. A confirmed permanent SUPER_ADMIN sign-in can disable a matching legacy row, so a live login is not a read-only account check.

The user's real account status and credential possession remain open. An isolated restore can verify identifier, role, activation and temporary-password status by projecting those fields only. Confirm actual credential possession by private sign-in to the isolated copy. For a missing account, use the supported offline `bootstrap-admin` procedure in [Administrator access](ADMIN_ACCESS.md). For an existing account with an unknown password, have another confirmed SUPER_ADMIN issue a reset. If there is no confirmed administrator and the existing password is unavailable, provision a separate unique recovery identity offline on the approved copy. Review that recovery identity with the owner after access is restored.

## Administrative API inventory and coverage

Paths include the external `/api` prefix. **Partial** means some applicable cases remain open. **Open** means evidence is still needed. Role-gate coverage, when reported below, specifically covers missing, invalid and expired sessions on protected routes and regular ADMIN denial on privileged account operations. Public and dual-view reads intentionally use different expectations.

| Method | Endpoint | Required role | Test scenario | Expected result | Actual result | Status |
| --- | --- | --- | --- | --- | --- | --- |
| GET | /api/auth/csrf | Public | Obtain token for cookie writes | 200 and token header name | 200 and usable CSRF header in the real browser/API runs | Partial |
| POST | /api/auth/authenticate | Public + CSRF | Login, default credentials, malformed body, invalid credentials, missing CSRF | 200 / 400 / 401 / 403 per case | 200 for valid login, 400 for malformed or missing JSON, 401 for bad/default credentials, 403 for missing CSRF | Partial |
| GET | /api/auth/me | ADMIN, SUPER_ADMIN or rotation | Identity and revoked session | 200 / 401 | 200 for confirmed and rotation identities, 401 after session revocation | Partial |
| POST | /api/auth/password | ADMIN, SUPER_ADMIN or rotation | Change password and invalidate session | 204, then old token 401 | 204 on rotation, old password and session subsequently rejected | Partial |
| POST | /api/auth/logout | Public, CSRF with cookie | Revoke cookie and bearer sessions | 200, then old token 401 | 200 with cookie cleared and old cookie/bearer rejected | Partial |
| GET | /api/auth/admins | SUPER_ADMIN | List sanitized records, deny ADMIN | 200 / 403 | 200 and password omitted, ADMIN 403 | Partial |
| POST | /api/auth/admins | SUPER_ADMIN | Create temporary ADMIN, reject short password | 200 / 400 | 200 for temporary ADMIN and 400 for short password | Partial |
| PUT | /api/auth/admins/{id} | SUPER_ADMIN | Edit, disable, deny self-demotion and escalation | 200 / 403 | 200 for change/disable and 403 for self-demotion and attempted escalation | Partial |
| DELETE | /api/auth/admins/{id} | SUPER_ADMIN | Delete another administrator and revoke sessions. Deny self-deletion, temporary sessions and missing CSRF. | 204 / 403 / 404 | 204 and the deleted account's session and login returned 401. The authorization and CSRF checks returned 403, and targeting a non-administrator returned 404. | Verified locally |
| POST | /api/auth/admins/{id}/password | SUPER_ADMIN | Reset and revoke old credentials | 200, old credentials 401 | 200 with session invalidated and old password rejected | Partial |
| GET | /api/news | Public / content admin | Published-only public view and full editor list | 200 with role-filtered records | 200 with filtered anonymous list and full editor list | Partial |
| GET | /api/news/{id} | Public / content admin | Editor reads draft, anonymous draft hidden | 200 / 404 | 200 for editor draft read and 404 for anonymous draft read | Partial |
| POST | /api/news | Content admin | Create draft, validate fields, media and slug | 200 / 400 / 409 | 200 for draft, 400 for invalid fields/media and 409 for duplicate slug | Partial |
| PUT | /api/news/{id} | Content admin | Edit and publish, validate media | 200 / 400 | 200 for edit/publication and 400 for invalid updates, rejected update left DB intact | Partial |
| DELETE | /api/news/{id} | Content admin | Delete and hide from public | 204 and public 404 | 204 and removed from public reads | Partial |
| GET | /api/projects/ | Public | Legacy project list | 200 | 200 in real browser/API integration | Partial |
| GET | /api/projects/{title} | Public | Legacy title lookup, missing record, duplicate titles | 200 / 404 / 409 | 200 for unique title, 404 for absent title and 409 for ambiguous title | Verified for listed scenarios |
| GET | /api/projects/recent | Public | Recent projection and ordering | 200 with three newest records | 200 with the three newest records in descending date order | Verified for listed scenario |
| GET | /api/projects/get/{uuid} | Public | Read edited project by UUID, malformed and missing UUIDs | 200 / 400 / 404 | 200 with persisted changes, malformed UUID 400 and missing UUID 404 | Verified for listed scenarios |
| POST | /api/projects | Content admin | Create and persist image/PDF, reject unsupported upload | 200 / 400 | 200 with persisted image/PDF and 400 for invalid uploads | Partial |
| PUT | /api/projects/{uuid} | Content admin | Update, preserve UUID and omitted files | 200 | 200, same UUID, existing files preserved when omitted | Partial |
| DELETE | /api/projects/{uuid} | Content admin | Delete and remove public detail | 204 and public 404 | 204, public detail returned 404 | Partial |
| POST | /api/projects/media | Content admin | Validate and store supported image/PDF | 200 / 400 | 200 for valid media, 400 for unsupported upload, 401 without session | Partial |
| GET | /api/opportunities/admin | Content admin | List and role enforcement | 200 / 401 / 403 | 200 in real browser integration and 401 when unauthenticated, USER authority returned 403 | Partial |
| POST | /api/opportunities/admin | Content admin | Draft, duplicate and invalid input | 200 / 409 / 400 | 200 for draft, 409 for duplicate slug and 400 for invalid input | Partial |
| PUT | /api/opportunities/admin/{id} | Content admin | Edit and publish | 200 and public consistency | 200, public list/detail followed publication and availability | Partial |
| DELETE | /api/opportunities/admin/{id} | Content admin | Delete and remove from public list | 204 | 204, public list no longer included deleted record | Partial |
| GET | /api/training/admin | Content admin | List and role enforcement | 200 / 401 / 403 | 200 for authenticated request and 401 when unauthenticated, USER authority returned 403 | Partial |
| POST | /api/training/admin | Content admin | Draft, duplicate and invalid input | 200 / 409 / 400 | 200 for draft, 409 for duplicate slug and 400 for invalid input | Partial |
| PUT | /api/training/admin/{id} | Content admin | Edit and publish, check registration expiry | 200 and public consistency | 200, publication and registration expiry observed in API and lifecycle tests | Partial |
| DELETE | /api/training/admin/{id} | Content admin | Delete and remove from public list | 204 | 204, public list no longer included deleted record | Partial |

Related public consistency surfaces are GET `/api/news/public`, `/api/news/public/{id}`, `/api/news/slug/{slug}`, `/api/news/homepage`, `/api/projects/public`, `/api/projects/slug/{slug}`, `/api/opportunities/public`, `/api/opportunities/slug/{slug}`, `/api/training/sessions`, `/api/training/slug/{slug}`, and GET/HEAD of applicable `/api/uploads/**` resources including the dedicated PDF route. Legacy POST `/api/auth/register` is denied.

## Production backup and restore

The backup requires either an approved, verified infrastructure snapshot mechanism or an approved write freeze and controlled shutdown. The current EKE process owns embedded H2. An independent JDBC process or raw copy of the open MVStore is unsuitable. The controlled shutdown is a production change and was deferred under the execution rules. The commands below are for the operator's approved maintenance window. Confirm the files against current process metadata before the window. The offline H2 Backup tool requires a closed database. [H2 backup documentation](https://www.h2database.com/html/tutorial.html#online_backup)

Quiesce upstream writes, confirm other writers are stopped, then run the following on the VPS as an authorized operator. Keep the backup and all restored copies under restricted access. The restore destination must have verified free space and contain neither symlinks nor existing data.

```bash
set -euo pipefail
umask 077
backup=$(mktemp -d /var/backups/eke-production-release.XXXXXXXX)
unzip -p /root/eke/app.jar BOOT-INF/lib/h2-2.3.232.jar > "$backup/h2-2.3.232.jar"
tar -C / -cpf "$backup/frontend-proxy.tar" \
  usr/share/nginx/html etc/nginx/nginx.conf etc/nginx/default.d/eke.conf
if test -f /etc/eke-production-backend.env; then
  cp -p /etc/eke-production-backend.env "$backup/previous-backend.env"
  chmod 600 "$backup/previous-backend.env"
fi
systemctl stop eke-production-backend.service
test "$(systemctl show -p ActiveState --value eke-production-backend.service)" = inactive
command -v fuser >/dev/null
if fuser /root/eke/data/mydb.mv.db; then exit 1; fi
java -cp "$backup/h2-2.3.232.jar" org.h2.tools.Backup \
  -dir /root/eke/data -db mydb -file "$backup/h2.zip"
tar -C /root/eke -cpf "$backup/uploads.tar" uploads
cp -p /root/eke/app.jar "$backup/previous-app.jar"
systemctl cat eke-production-backend.service > "$backup/previous-unit.txt"
(cd "$backup" && sha256sum h2-2.3.232.jar h2.zip uploads.tar frontend-proxy.tar previous-app.jar previous-unit.txt > SHA256SUMS)
if test -f "$backup/previous-backend.env"; then
  (cd "$backup" && sha256sum previous-backend.env >> SHA256SUMS)
fi
systemctl start eke-production-backend.service
systemctl is-active eke-production-backend.service
```

For an initial rehearsal, confirm the original service and public reads recover before releasing the maintenance window. If backup fails, keep the partial artifacts private and recover the original service before retrying. For final cutover keep writers paused and follow the procedure below before opening writes. Confirm the static tree, include files and systemd drop-ins remain frozen during capture. Preserve executable unit and drop-in files through the host's restricted configuration backup procedure. The unit text in this procedure is an inspection record.

```bash
# Set backup to the restricted directory produced above.
(cd "$backup" && sha256sum -c SHA256SUMS)
unzip -t "$backup/h2.zip"
tar -tf "$backup/uploads.tar" >/dev/null
qa=$(mktemp -d /var/backups/eke-qa.XXXXXXXX)
rc=$(mktemp -d /var/backups/eke-rc.XXXXXXXX)
for target in "$qa" "$rc"; do
  mkdir "$target/data"
  java -cp "$backup/h2-2.3.232.jar" org.h2.tools.Restore \
    -file "$backup/h2.zip" -dir "$target/data" -db mydb
  tar -C "$target" -xpf "$backup/uploads.tar"
  test -s "$target/data/mydb.mv.db"
done
```

For each copy, use `java -cp "$backup/h2-2.3.232.jar" org.h2.tools.Shell` and enter the verified absolute clone URL `jdbc:h2:file:/absolute/clone/data/mydb;IFEXISTS=TRUE` and credentials at the prompts. Preserve required H2 options and avoid command-line passwords. Capture the baseline before applying missing scripts in order as documented in [H2 migrations](../deploy/staging/migrations/README.md). After each `RUNSCRIPT FROM '/absolute/path/to/00N-name.sql';` check the outcome. H2 DDL commits independently. If any migration fails, preserve evidence and restore into a fresh copy before retrying.

```sql
SELECT table_name FROM information_schema.tables WHERE table_schema = 'PUBLIC' ORDER BY table_name;
SELECT table_name, constraint_name, constraint_type FROM information_schema.table_constraints
WHERE table_schema = 'PUBLIC' ORDER BY table_name, constraint_name;
SELECT sequence_name, base_value, increment FROM information_schema.sequences
WHERE sequence_schema = 'PUBLIC' ORDER BY sequence_name;
SELECT table_name, column_name, identity_base FROM information_schema.columns
WHERE table_schema = 'PUBLIC' AND is_identity = 'YES' ORDER BY table_name, column_name;
SELECT COUNT(*) FROM admins;
SELECT COUNT(*) FROM news;
SELECT COUNT(*) FROM projects;
```

Record the count for each additional table known to exist. After migration 005, inspect only `id`, `username`, `role`, `active` and `temporary_password` for the intended owner in the restricted QA session. Check sequences and identity bases against the stored keys. An empty sequence list is valid when keys use identity columns.

Compare pre/post counts and identifiers across admins, news, projects and the opportunity/training tables when present. Review expected legacy publication-state changes, role normalization and URL references. Inspect `INFORMATION_SCHEMA.TABLE_CONSTRAINTS` and `INFORMATION_SCHEMA.SEQUENCES`. On QA only, insert one record per writer and confirm generated keys do not collide. Verify uploads against database references, including images, PDFs, News draft restrictions and public responses through the isolated proxy. Use per-environment signing keys, restricted runtime accounts, private uploads and an isolated same-origin listener. After moving a private clone to its approved service storage, make the working directory the parent of its own `uploads` directory. Start the candidate with `ddl-auto=validate` and `IFEXISTS=TRUE`. QA writes, reset passwords and test uploads stay in the QA copy.

## Final cutover and rollback

1. Rehearse the complete procedure on QA. Record migrations, schema checks, media checks, current backend and frontend pointers, nginx upstream and systemd configuration. Audit production proxy routes and ports on the maintenance day.
2. Treat the initial candidate as a staging rehearsal copy. Log all approved client changes with stable IDs/slugs, dependencies and media checksums. Before cutover freeze writers in both environments. Take a fresh consistent production database and media snapshot, then build a distinct final candidate from it. Replay only approved editorial changes on that copy after checking conflicts against the latest production rows and media. Resolve conflicts explicitly. Keep temporary accounts and QA fixtures out of the promotion.
3. Keep the former runtime and media intact. Switch the approved production backend, static frontend and proxy together to the reviewed candidate. Validate startup and execute read-only smoke tests while writes are paused. Confirm content counts, representative existing media and private routes. Open writes only after sign-off.
4. For failure before writes reopen, quiesce the candidate, retain its files, restore the prior systemd/proxy and frontend artifacts or pointers, validate nginx configuration with `nginx -t`, restore the prior upstream and restart the original runtime with its retained files. Verify service state and public reads before resuming writes.
5. For failure after writes reopen, freeze writers, capture the candidate DB and media using the same closed-file backup procedure, and reconcile intervening changes before reverting data or opening writes on the old runtime. Do not drop post-cutover client changes by switching back to an earlier database. Record reconciliation, data owner approval and verification independently.

After restoring the verified pre-cutover unit, environment, proxy and frontend pointers in step 4, reload and verify the recovered services. Keep the write freeze active through this smoke test.

```bash
systemctl daemon-reload
nginx -t
systemctl restart eke-production-backend.service
systemctl reload nginx
systemctl is-active eke-production-backend.service nginx
curl --fail --silent --show-error -o /dev/null http://127.0.0.1:8080/api/projects/
```

Also check the public HTTPS path and known images/PDFs. The observed production frontend root is a directory. Rehearse the approved switch to a separate candidate directory and the nginx root restoration in an isolated configuration before the first use on production.

## Client handover

Sign in privately to the authorized release candidate using the confirmed owner account. In **Administrators**, select **Add administrator**, enter the agreed individual username, select **ADMIN**, enable the account and issue a unique random temporary password. Share the login URL and identifier separately from a password-manager one-time secret. The client signs in, rotates the temporary password privately, and signs in again. Verify permitted modules and representative supported upload types. A SUPER_ADMIN can issue a reset or disable access from **Administrators**. Keep credential entry and delivery off recordings and screenshots.

## December 16 demo

Use an isolated demo database and its own uploads directory for live edits. Start with the owner already signed in and keep the account handoff private. Show a News draft, preview public visibility, publish and unpublish. Use a sample Project to demonstrate image/PDF selection and file replacement. Show publication and registration settings in Opportunity and Training. Demonstrate the client view with an approved temporary QA administrator. With an unavailable hosted demo account, use the [local disposable setup](LOCAL_FULL_STACK_SETUP.md) for the walkthrough.

## Defects and remaining verification

The test environment initially blocked Edge launch and Mockito self-attach. Running Edge outside the sandbox and preloading the locally installed Byte Buddy agent recovered those runs. The source fix handles two project rows sharing a title by returning HTTP 409 from the legacy title endpoint. Unique titles and UUID/slug detail routes remain supported. The audit added authentication/API and client-browser regression coverage.

- **Release blocker** — Obtain an approved consistent production snapshot, verify a restore and both separate production-derived copies, verify migrations and media, and rehearse cutover and rollback. The report's commands use observed production paths, but live config switching and backup provenance still need operator verification.
- **Demo blocker for hosted staging** — Owner identity and permanent SUPER_ADMIN sign-in require private verification. Existing hosted staging data and proxy behavior require an isolated validation path for CRUD.
- **High** — Verify full endpoint input/ID/duplicate/missing-record coverage and actual HTTPS proxy responses. For publishing, verify newly created and renamed detail routes against the recorded route-manifest behavior in [Local full-stack setup](LOCAL_FULL_STACK_SETUP.md).
- **High** — Resolve the production runtime difference before cutover. The current unit runs as root and listens on all interfaces at 8080. Verify network ingress and the candidate's restricted runtime, bind address, media ownership and proxy routing. Public reachability of the backend listener was not tested.
- **Medium** — Complete browser validation of all edit/delete workflows, translated editor copy where supported, slow-network loading and error notifications, session expiration redirects and representative media failures. A module has no general multilingual content workflow unless its source exposes localized fields.

## Run evidence

Staging candidate validation passed with 56 backend tests and a packaged Spring Boot JAR. Frontend lint, type checking, the production-mode static build and staging SEO verification passed. Playwright reported 50 passing tests and one opt-in skip. The separate full-stack run exercised the live Projects lifecycle and restarted the packaged backend against disposable file H2 with schema validation enabled. The repository bundle contains no new migration, and the staging deployment workflow does not apply the offline SQL scripts.

| Run | Observed result |
| --- | --- |
| Maven verify | **55 passed**, zero failures, errors or skips. A retry preloaded the locally installed Byte Buddy agent after the Windows sandbox blocked Mockito's self-attach. New tests cover malformed/missing login bodies and 21 protected routes with missing, invalid and expired sessions. All four privileged operations returned 403 for a valid ADMIN. Regressions cover title ambiguity and the recent Projects feed. |
| Frontend lint, typecheck and static export | Passed on the current working tree. |
| Playwright regression | **50 passed, 1 skipped**. The opt-in Projects live spec was skipped by its default guard. The separate full-stack suite exercised live Projects against disposable H2. Browser regressions used a dedicated loopback port. Contact tests intercepted the webhook. |
| Full-stack browser run | Passed against disposable file H2. Real owner login and rotation, account create/edit/disable/reset, News and Projects forms, Opportunity creation, Training API creation, public rendering, images/PDF, Project edit/delete, News unpublish and persistence after restart with validate were exercised. |
| Temporary client ADMIN | Passed browser and direct API checks for login redirect, forced password rotation, access to the four content modules and 403 from administrator management. A real ADMIN created, updated and deleted an Opportunity draft. It stayed hidden from the public API. The account also uploaded a PNG and PDF, and both retrieval responses matched the uploaded bytes. |
| News browser/API integration | Passed. Real cookie login, CSRF, schedule, publish, edit, unpublish and delete, cover replacement and media privacy, filtering and logout. |
| Offline deployment guards | Git Bash passed the branch, readiness, deployment-user, URL and explicit backend activation guards using mocked SSH/SCP. Linux-only activation and rollback fixtures were skipped by the script on Windows. |
| H2 backup/restore rehearsal | Closed and backed up a synthetic file using H2 2.3.232. Restored twice and read back the original row in both. QA allocated the next identity and accepted a new row, while the release fixture still contained only the baseline row. No production-derived data was used. |
