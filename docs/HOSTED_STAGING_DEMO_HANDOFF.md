# EKE hosted staging and client demonstration handoff

December 15, 2026 · Demonstration December 16, Europe/Skopje

| Gate | Assessment | Evidence required |
| --- | --- | --- |
| **CLIENT DEMONSTRATION** | **BLOCKED** | Confirm private permanent SUPER_ADMIN sign-in, approve and verify a hosted demonstration environment, and complete hosted smoke tests. The disposable local walkthrough remains a fallback. |
| **PRODUCTION RELEASE** | **BLOCKED** | Separate approval, verified production backup and migration, reconciliation and cutover rehearsal, restricted runtime and ingress, and production smoke tests. |

## Current evidence

- Read-only VPS inspection confirmed both backends active. Production runs as root in `/root/eke` and binds port 8080 on all interfaces. Staging runs as `eke-staging-backend` in `/srv/eke-staging-backend` and binds loopback port 18081. External reachability of 8080 remains unverified. Both staging release pointers resolve to revision `965676cac3f5e2d5c11cc501b9fafdc3ca04f7c3`, run `49281169628-1`. The host showed 31 GiB free on ext4 and no LVM layer.
- Public staging HTTP redirected to HTTPS with 301. HTTPS login page returned 200 with `X-Robots-Tag: noindex, nofollow`. Robots disallows all crawling. Anonymous `GET /api/auth/me` returned 401. Authenticated HTTPS, certificate renewal, complete route headers and media checks remain pending.
- Owner account existence, activation, role, permanence and password possession are unverified. Isolated QA verified the SUPER_ADMIN roster workflow and the ADMIN permission boundary, including password rotation and media uploads. No production backup or clone, migrations against production data, staging switch, hosted authenticated smoke tests or client account creation occurred in this phase. No candidate content has been prepared.
- The working tree contains 30 tracked changes plus untracked files. Backend source changes handle ambiguous legacy Project titles with 409. Backend tests extend auth and Project coverage, and the frontend script extends full-stack QA. The remaining frontend changes cover dependencies, CSS, page layout, contact forms and public components. The auth implementation is already committed at the deployed base revision. `git diff --check` found no whitespace errors. The earlier QA tested the whole working tree. Test the proposed release selection again.

## Approval sequence

1. Approve the production maintenance window and the snapshot block below. Coordinate a freeze on deployments and file writers, including uploads and scheduled integrations. The backend stop interrupts production API availability. The static frontend remains served. Measure media size and verify space for the archive plus separate restores before stopping. Confirm tool availability, service ownership of the live DB, paths, mounts and recovery access. Establish who can access the production-derived data before copying.
2. Use the resulting immutable backup to restore and validate the isolated QA copy and clean RC. Confirm migrated schema, content, media and owner identity. Use the QA copy for any fixture writes. Confirm the intended privacy boundary before any production-derived copy is reachable through a preview hostname. Search indexing settings do not restrict access.
3. Approve the exact Git file selection, commit, push and hosted staging activation after rehearsal. Pushing to `staging` can deploy the frontend automatically if the workflow is enabled. Treat push as a deployment action. Approve the staging DB/media switch separately after inspection of live ownership, ACLs, env keys and the migration results. Keep both old release pointers and the old DB/media pair.
4. The owner can verify credentials privately once the target is confirmed. Approve any owner recovery or temporary hosted QA identity before changing an account. The owner creates actual client accounts after smoke sign-off. Production cutover requires its own approval.

## Production snapshot approval block

Use the documented controlled shutdown and matching H2 2.3.232 offline backup. The current architecture gives the running JVM ownership of embedded H2. Capturing the closed database and media under one freeze avoids inconsistent references. A provider snapshot would require independent verification of consistency and recovery before use. [H2 backup documentation](https://www.h2database.com/html/tutorial.html#online_backup)

Run as root in Bash on the verified VPS during the approved window. This block affects only the production backend service and writes a new private backup directory. The trap attempts to restart the original service on any failure after a stop was attempted. Keep the write freeze in place until external HTTPS reads and representative media recover. If the trap or smoke fails, run the recovery commands below and investigate with the original artifacts in place.

```bash
set -euo pipefail
umask 077
unit=eke-production-backend.service
systemctl is-active --quiet "$unit"
command -v fuser >/dev/null
test -s /root/eke/data/mydb.mv.db
test -d /root/eke/uploads
backup=$(mktemp -d /var/backups/eke-production-release.XXXXXXXX)
printf 'Backup directory %s\n' "$backup"
unzip -p /root/eke/app.jar BOOT-INF/lib/h2-2.3.232.jar > "$backup/h2.jar"
test -s "$backup/h2.jar"
files=(root/eke/app.jar etc/systemd/system/eke-production-backend.service
       usr/share/nginx/html etc/nginx/nginx.conf etc/nginx/default.d/eke.conf)
for optional in etc/eke-production-backend.env etc/systemd/system/eke-production-backend.service.d; do
  if test -e "/$optional"; then files+=("$optional"); fi
done
tar -C / -cpf "$backup/runtime.tar" "${files[@]}"
trap 'systemctl start "$unit"' EXIT
systemctl stop "$unit"
test "$(systemctl show -p ActiveState --value "$unit")" = inactive
if fuser /root/eke/data/mydb.mv.db; then exit 1; fi
java -cp "$backup/h2.jar" org.h2.tools.Backup -dir /root/eke/data -db mydb -file "$backup/h2.zip"
tar -C /root/eke -cpf "$backup/uploads.tar" uploads
systemctl start "$unit"
systemctl is-active --quiet "$unit"
curl -qfsS --max-time 15 -o /dev/null http://127.0.0.1:8080/api/projects/
curl -qfsS --max-time 15 -o /dev/null https://ekebitola.org/
trap - EXIT
(cd "$backup" && sha256sum h2.jar h2.zip uploads.tar runtime.tar > SHA256SUMS)
(cd "$backup" && sha256sum -c SHA256SUMS)
unzip -t "$backup/h2.zip"
tar -tf "$backup/uploads.tar" >/dev/null
tar -tf "$backup/runtime.tar" >/dev/null
```

Immediate recovery uses the original DB, uploads, service and frontend.

```bash
systemctl start eke-production-backend.service
systemctl is-active eke-production-backend.service
curl -qfsS --max-time 15 -o /dev/null http://127.0.0.1:8080/api/projects/
curl -qfsS --max-time 15 -o /dev/null https://ekebitola.org/
```

Retain failed backup artifacts in restricted storage and mark them unusable. Archive and restored DB access must be limited to authorized operators.

## Restore and migration rehearsal

Use the backup path printed above as `backup` in the same private shell. Validate archive membership and reject link entries, special files or unsafe paths before extracting uploads. Do this twice into fresh, restricted directories.

```bash
(cd "$backup" && sha256sum -c SHA256SUMS)
qa=$(mktemp -d /var/backups/eke-qa.XXXXXXXX)
rc=$(mktemp -d /var/backups/eke-rc.XXXXXXXX)
for target in "$qa" "$rc"; do
  mkdir "$target/data"
  java -cp "$backup/h2.jar" org.h2.tools.Restore -file "$backup/h2.zip" -dir "$target/data" -db mydb
  tar -C "$target" -xpf "$backup/uploads.tar"
  test -s "$target/data/mydb.mv.db"
  test -d "$target/uploads"
done
```

Use H2 Shell against the clone's absolute file URL with `IFEXISTS=TRUE` and private interactive database credentials. Record pre/post table counts, stable IDs, constraint and sequence metadata, duplicate keys, orphan references, publication states and file path mappings. Identify missing migrations from schema evidence and apply the reviewed numbered SQL in order on QA using `RUNSCRIPT FROM '/absolute/path/to/reviewed-migration.sql';`. Record exact filenames and checksums. H2 DDL may persist on failure. Re-restore into a fresh directory for a retry. Repeat the verified sequence on RC. [Detailed SQL and baseline checks](PRE_RELEASE_QA_HANDOFF.md#production-backup-and-restore)

Start QA with `ddl-auto=validate`, separate JWT signing material and its own uploads root. Compare referenced files and sample checksums for public images and PDFs, private draft media, absolute URL references and files linked from legacy content. Review any legacy administrator rows and known fixture markers with the owner. On QA only, exercise key allocation, relationships, publication and account changes. Verify the clean candidate independently against the restorable baseline and the expected migration deltas. Stop both copies before moving DB files. The candidate must have a fresh staging signing key, a staging-only embedded URL, closed-file validation, and a dedicated runtime account with privileges scoped to its DB and media.

## SUPER_ADMIN and client onboarding

After migration 005, query only the expected identifier, ID, role, active and temporary-password fields on the closed QA clone. Confirm a unique active `SUPER_ADMIN` with `temporary_password=false`. Keep the identifier and result in the private operator record. Login can disable a matching legacy default row. Treat login as a write and do the first check on isolated QA.

After the target is approved, privately open [Hosted staging sign-in](https://preview.ekebitola.org/login/) in a private browser window. Verify the HTTPS hostname, enter your account identifier and password from your password manager, then open **Administrators** in the Admin Panel and confirm the roster loads. Record the outcome without screenshots of account details, passwords or session material. Sign out when done.

If the password is unavailable, a confirmed SUPER_ADMIN can select the owner in **Administrators** and use **Reset password**. Deliver the generated temporary password using an approved one-time secret, rotate privately at first sign-in, and sign in again. If there is no confirmed administrator, use a unique approved offline recovery identity with the matching JAR and isolated DB while the service is stopped, using the hidden password prompt. Review the recovery identity after access is restored. [Administrator access and offline recovery](ADMIN_ACCESS.md)

To onboard a client, sign in as SUPER_ADMIN, open **Administrators**, select **Add administrator**, enter the agreed individual identifier, choose **ADMIN** and enable the account. Generate a unique temporary password and deliver it separately from the sign-in link and identifier. The client must change it at first login, then sign in again. Verify ordinary ADMIN can use News, Projects, Opportunities and Training, upload supported images and PDFs and change their own password. The four administrator-management API operations must return 403 for ordinary ADMIN. Temporary QA users stay on the disposable database even if disabled accounts are retained by design.

## Deployment review and staging switch

- Review the release selection against the base revision. A conservative first selection is the two Project source files, the two backend regression files and the revised full-stack test. Confirm whether the 25 remaining tracked frontend dependency and presentation edits belong in this demo. Exclude untracked tooling, local outputs and unrelated drafts. Build and verify the exact selected revision before activation.
- Confirm CI artifact source IDs and deploy workflow environment gates. Use the staging workflow on the staging branch with explicit backend activation when needed. Inspect auto-deploy variables before any push. Measure how the frontend export sources its detail route manifest. Verify newly published and renamed content via both direct URL and navigation. [Workflow](../.github/workflows/deploy-staging.yml)
- Verify the environment by key and effective behavior without dumping values. Check database URL and schema validation, JWT key separation, Secure cookie setting, same-origin calls and CORS policy, loopback bind, proxy origin/host/proto handling, upload permissions and request limits, Spring authorization for News media, dedicated Project PDF handling, and staging robots/noindex for both HTML and API locations. The current application configuration specifies 50 MB multipart limits. Check the active nginx body limit and application per-type rules. Ensure no static alias exposes private media.
- The existing release script requires real `data` and `uploads` directories and pins application media resolution under the backend working directory. Its automatic rollback only restores release pointers. The candidate DB and uploads must switch as a pair, and staging must remain unavailable for external writes during the switch. Avoid exposing a mixed frontend/backend release.

Proposed storage switch commands for the existing fixed-path layout are below. Submit a fully resolved command block after QA, including the prepared directory, verified environment and ownership changes, previous pointers, cutover window and an exact activation command for the selected artifact. This draft assumes staging JDBC continues to target `/srv/eke-staging-backend/data/mydb` and that its protected credentials can open the migrated candidate. If credentials differ, validate and rehearse the protected configuration change and its rollback before approval.

```bash
set -euo pipefail
base=/srv/eke-staging-backend
unit=eke-staging-backend.service
next="$base/rc-prepared"
old="$base/before-rc"
test ! -e "$old" && test ! -L "$old"
for path in "$base/data" "$base/uploads" "$next" "$next/data" "$next/uploads"; do
  test -d "$path" && test ! -L "$path"
  test "$(stat -c %d "$path")" = "$(stat -c %d "$base")"
done
test -s "$next/data/mydb.mv.db"
systemctl stop "$unit"
test "$(systemctl show -p ActiveState --value "$unit")" = inactive
if fuser "$base/data/mydb.mv.db" "$next/data/mydb.mv.db"; then exit 1; fi
install -d -m 0700 "$old"
mv -T "$base/data" "$old/data"
mv -T "$base/uploads" "$old/uploads"
mv -T "$next/data" "$base/data"
mv -T "$next/uploads" "$base/uploads"
systemctl start "$unit"
systemctl is-active --quiet "$unit"
curl -qfsS --max-time 15 -o /dev/null http://127.0.0.1:18081/api/projects/
```

Keep the operator and deployment lock held across the switch and verify closed-file ownership, modes, ACLs and free space before attempting it. Run the block with the already-compatible staged build or coordinate its start with the approved paired release activation. On any partial failure inspect which originals reached `before-rc` while the backend remains stopped. For each saved original, move any installed candidate directory back to the now-empty corresponding `rc-prepared` path, then move the original back to its fixed path. Leave originals that never moved in place. Restore the previous protected env, proxy and release pointers if changed, then run `systemctl daemon-reload` if unit config changed, `nginx -t`, start the original staging service and reload nginx if the proxy changed. Verify local and public HTTPS reads before reopening access. If editorial writes began, keep the candidate DB and media together and reconcile them before reverting.

## Hosted smoke and outstanding API coverage

Use a restricted disposable hosted copy with separate DB, uploads and JWT key for the write smoke. Check the final staging RC with read verification and approved owner sign-in after smoke. Capture sanitized status codes, assertions and timestamps.

| Check | Hosted result |
| --- | --- |
| HTTPS redirect, login shell, noindex and anonymous identity | Passed as recorded above |
| Permanent owner login, disposable ADMIN login, ADMIN self-service password rotation and SUPER_ADMIN roster management | Pending |
| News, Projects, Opportunities and Training create, edit, delete and public visibility | Pending |
| Image/PDF uploads and retrieval, MIME and size rejection, preservation on rejected edits | Pending |
| Cookie flags, CSRF, forbidden ADMIN access, session expiry and redirect | Pending |
| Direct and navigated public detail URLs, including new or renamed items | Pending |

Prioritize rejected unauthenticated, expired, revoked and wrong-role sessions, cross-origin and CSRF checks, admin uniqueness and forbidden updates, malformed and nonexistent IDs, duplicate slug handling, atomic rejected writes, file type and size limits, and protection of draft image/PDF references. Check count, stored values and file inventories after rejected requests. Confirm upload replacement and deletion behavior. Then close module-specific payload and date boundary cases, validate empty/error states and record route-by-route results. Prior QA covers selected cases as listed in the [endpoint inventory](PRE_RELEASE_QA_HANDOFF.md#administrative-api-inventory-and-coverage).

## Editorial preservation and production cutover

Keep a restricted change ledger from the initial snapshot onward. Record approved candidate additions, edits and deletes with baseline versions or content fingerprints, stable keys, slugs, dependencies, approvals and media checksums. Include client account identifiers and intended roles without exporting credential material into the ledger. While both sites are writable, detect conflicts against production changes to the same records, roles, aliases and media.

At the separately approved cutover freeze both writers and capture consistent database and media backups of both sides. Build a distinct final candidate from the latest production snapshot, rerun the verified migrations, and replay approved staging deltas with reviewed ID mapping and deletion ordering. For account conflicts review identifiers and roles with the owner. Rehearse a restricted account transfer if preserving client credentials is required, or have the owner reissue credentials. Confirm media references, public visibility, sequence allocation, approved account roster and absence of fixture records/files. Use fresh production signing material and verify restricted runtime, ingress, ports, proxy and static frontend before reopening writes. Keep the previous environment intact. Revert the application, proxy and DB/media pair together if pre-write smoke fails. For rollback after writes reopen, freeze and snapshot the active candidate and reconcile new writes before reopening the former environment. [Production rollback procedure](PRE_RELEASE_QA_HANDOFF.md#final-cutover-and-rollback)
