# EKE first production activation — 18 December 2026

Decision **NO-GO**. These are operator instructions for a later authorized window. The production and staging JVMs both use file H2. The owner approved the current staging H2 database and its paired media. Preserve every administrator row and its stored credentials, role, active flag, temporary-password flag and version.

## Before scheduling

1. Apply the branch and environment settings in [production data preparation](PRODUCTION_DATA_PREPARATION.md). Protect main and staging, require the named CI checks and PRs, restrict bypass and force pushes. Restrict the production environment to main. Verify its dedicated non-root PRODUCTION_USER, PRODUCTION_HOST, PRODUCTION_SSH_KEY and pinned PRODUCTION_KNOWN_HOSTS by name and ownership. The audit found main unprotected, zero effective rules and only a staging environment visible. Secret APIs required authentication.
2. Inventory other consumers of the legacy deploy key with its owner. Disable backend.yaml and frontend.yaml in Actions, drain running and pending legacy jobs, and revoke their production access including historical reruns. Verify the old credential no longer authorizes production. Retire PR #9 as superseded after review. Current main still permits manual legacy backend installation and restart under the same unit name as the planned service. Its frontend workflow can replace the shared document root on a main frontend push.
3. In an integration checkout based on staging, merge origin/main using --no-commit --no-ff. Resolve the backend workflow deletion, keep the inert helper and retirement fixture, and keep staging's full deploy-staging.yml. Inspect the entire resulting index with git diff --cached origin/staging. Require a zero application/migration tree delta or repeat QA for every change. Bring this resolution through review to staging, run hosted CI and recheck the deployed identities. Promote via a same-repository staging-to-main PR and preserve ancestry with a merge commit. Keep the literal false and PRODUCTION_AUTO_DEPLOY_ENABLED=false through promotion.
4. Record owner acceptance of the *data* snapshot, including upload hashes, row counts, publication state and permissible loss of intervening production writes. The application Git hash does not identify database content. Capture staging H2 and uploads as a consistent pair through a separately authorized freeze or supported consistent snapshot. Restore into a private alternate directory. Validate scripts 001–005 in deploy/staging/migrations against the snapshot's actual schema. Already-migrated staging data should pass schema validation without replay. Preserve every application account verbatim, keep production signing and JDBC secrets independent, disable bootstrap and verify login, rotation, ADMIN denial, CSRF, logout and media access in isolation. Test the exact candidate JAR with production settings, SQL init disabled and schema validation enabled.
5. Prepare isolated release and runtime accounts, persistent data/uploads outside release directories, loopback port 18082, scoped guard, env and Nginx config using [host procedure](PRODUCTION_DEPLOYMENT_QA.md). Neither managed root nor the host seal existed at audit. Inventory the exact old unit, drop-ins, JAR, frontend, config, ACLs and routing files on the day. Rehearse restoring those specific files and the approved data on a replica; record paths, versions and actual recovery time. Have the off-host encrypted backup destination and owner available.

## Backup commands and restore gate

Run as root in Bash only in the approved maintenance window with writes frozen, legacy deploy access retired and the activation lock held. Capture the runtime/config recovery bundle as in the December 15 rehearsal. The H2 and uploads below form one recovery point. Keep the legacy tree in place. If any check fails, hold maintenance and recover the existing service.

~~~bash
set -euo pipefail
umask 077
exec 9>/root/eke/.backend-deploy.lock
flock -n 9
B=$(mktemp -d /var/backups/eke-first-cutover-XXXXXXXX)
OLD=/var/backups/eke-production-data-20261215T223334Z.fMkdHbvS
(cd "$OLD" && sha256sum -c SHA256SUMS >/dev/null)
systemctl show eke-production-backend.service -p FragmentPath -p DropInPaths
test "$(systemctl show eke-production-backend.service -p DropInPaths --value)" = ""
tar --acls --xattrs --numeric-owner -cpf "$B/legacy-config.tar" -C / etc/systemd/system/eke-production-backend.service etc/nginx/nginx.conf etc/nginx/default.d/eke.conf
systemctl stop eke-production-backend.service
test "$(systemctl show eke-production-backend.service -p MainPID --value)" = 0
command -v lsof >/dev/null
if lsof -t /root/eke/data/mydb.mv.db; then exit 1; fi
(cd /root/eke && sha256sum data/mydb.mv.db > "$B/db.sha256" && find uploads -type f -exec sha256sum {} + > "$B/uploads.sha256")
tar --acls --xattrs --numeric-owner -cpf "$B/persistence.tar" -C /root/eke data uploads
(cd "$B" && sha256sum persistence.tar legacy-config.tar > SHA256SUMS && sha256sum -c SHA256SUMS)
R=$(mktemp -d /var/backups/eke-first-restore-XXXXXXXX)
tar --acls --xattrs --numeric-owner -xpf "$B/persistence.tar" -C "$R"
(cd "$R" && sha256sum -c "$B/db.sha256" && sha256sum -c "$B/uploads.sha256" >/dev/null)
~~~

Verify the encrypted off-host copy independently. Boot a *second copy* of the restored data with compatible binaries on an isolated replica, confirm expected accounts, counts, relationships and media. Require the recorded result before any pointer or service cutover. Install the approved replacement data only into the empty managed persistence paths with runtime ownership. Follow the staging capture and import commands below. Application password hashes and accounts are part of the approved dataset. Keep staging environment files, signing keys, gateway credentials, mail credentials and deployment keys outside the transfer. If the approved production JDBC credential cannot open the restored database, stop. Rehearse a database-principal-only credential transition on a disposable copy and repeat account equivalence checks before adoption.

## Staging capture and import during the authorized window

Block staging writes and deployments and confirm no background media writers. Run in a dedicated root Bash shell on the VPS. Restore staging service on every exit after requesting the stop. A staging stop is deferred until the operator authorizes the window. Use the release SHA and backend tree marker recorded at freeze. All digest manifests are private. Capture production separately using the preceding production commands. Keep both sites' config and the original persistence trees separate.

~~~bash
set -euo pipefail
umask 077
S=$(mktemp -d /var/backups/eke-staging-cutover-XXXXXXXX)
SRC=/srv/eke-staging-backend
H2=/var/backups/eke-production-data-20261215T223334Z.fMkdHbvS/h2-2.3.232.jar
(cd "$(dirname "$H2")" && sha256sum -c SHA256SUMS >/dev/null)
(
  exec 8>/srv/eke-staging/deploy.lock
  flock -n 8
  systemctl is-active --quiet eke-staging-backend.service
  trap 'systemctl start eke-staging-backend.service' EXIT
  systemctl stop eke-staging-backend.service
  test "$(systemctl show eke-staging-backend.service -p MainPID --value)" = 0
  command -v lsof >/dev/null
  if lsof -t "$SRC/data/mydb.mv.db"; then exit 1; fi
  java -cp "$H2" org.h2.tools.Backup -dir "$SRC/data" -db mydb -file "$S/h2.zip" -quiet
  (cd "$SRC" && sha256sum data/mydb.mv.db > "$S/db.sha256" && find uploads -type f -exec sha256sum {} + > "$S/uploads.sha256")
  tar --acls --xattrs -cpf "$S/uploads.tar" -C "$SRC" uploads
  (cd "$S" && sha256sum h2.zip uploads.tar db.sha256 uploads.sha256 > SHA256SUMS)
)
curl -fsS --retry 15 --retry-all-errors http://127.0.0.1:18081/api/projects/ >/dev/null
(cd "$S" && sha256sum -c SHA256SUMS)
T=$(mktemp -d /var/backups/eke-staging-restore-XXXXXXXX)
mkdir "$T/data"
java -cp "$H2" org.h2.tools.Restore -dir "$T/data" -db mydb -file "$S/h2.zip"
tar --acls --xattrs -xpf "$S/uploads.tar" -C "$T"
(cd "$T" && sha256sum -c "$S/db.sha256" && sha256sum -c "$S/uploads.sha256" >/dev/null)
~~~

Keep T pristine. Use a second restore for QA. With secrets supplied from a private file or console, inspect INFORMATION_SCHEMA.TABLES, USERS and TABLE_CONSTRAINTS, count all application tables, and compare every ADMINS column ordered by ID in memory. Require equal values for every column, at least one enabled non-temporary SUPER_ADMIN, valid BCrypt encodings, and a failed BCrypt match against the default password for every default-named account (including disabled rows). Emit only counts and pass/fail. Verify referenced uploads, FK relationships, migration effects, and Hibernate validate startup. Exercise existing Super Admin login and create, update, disable, reset and delete a disposable ADMIN only on the QA copy. Verify a regular ADMIN cannot manage accounts. Repeat read-only production role checks with existing credentials before reopening. No bootstrap, account resets or SQL migrations may run against the approved snapshot during import.

After the complete data and access checks, confirm both managed paths are empty, dedicated real directories under the reviewed managed root, with correct ownership and no symlinks. Hold production service idle and ingress restricted throughout transfer. These commands are for first activation only:

~~~bash
set -euo pipefail
P=/srv/eke-production-backend
test "$(realpath "$P")" = "$P"
for d in data uploads; do
  test -d "$P/$d" && test "$(realpath "$P/$d")" = "$P/$d"
  test -z "$(find "$P/$d" -mindepth 1 -print -quit)"
done
test -z "$(find "$T/uploads" ! -type f ! -type d -print -quit)"
install -o eke-production-backend -g eke-production-backend -m 0600 "$T/data/mydb.mv.db" "$P/data/mydb.mv.db"
cp -a "$T/uploads/." "$P/uploads/"
chown -R eke-production-backend:eke-production-backend "$P/uploads"
find "$P/uploads" -type d -exec chmod 0700 {} +
find "$P/uploads" -type f -exec chmod 0600 {} +
(cd "$P" && sha256sum -c "$S/db.sha256" && sha256sum -c "$S/uploads.sha256" >/dev/null)
~~~

On any partial copy failure keep the service idle. Quarantine the partial pair and restore into empty managed directories again. Before reopening, verify every original account on a copy using the exact production runtime settings; confirm that the installed production environment and unit still match the approved private digests.

### Offline account gate on the disposable restore

Use the candidate Spring Boot JAR and Java 21 on the isolated QA host. Run the following with T set to a private disposable restore directory (a second restore of the verified archive). Supply the database principal and database password interactively on the trusted console. The database opens with IFEXISTS and read-only data access. Database exceptions and record contents are suppressed. The earlier raw database digest comparison covers every stored row, password hash, account version and relationship in the transfer.

~~~bash
set -euo pipefail
umask 077
A=$(mktemp -d)
test -s "${CANDIDATE_JAR:?}"
unzip -jq "$CANDIDATE_JAR" 'BOOT-INF/lib/h2-*.jar' 'BOOT-INF/lib/spring-security-crypto-*.jar' 'BOOT-INF/lib/spring-jcl-*.jar' -d "$A"
cat > "$A/VerifyAccounts.java" <<'JAVA'
import java.sql.*;
import java.util.*;
import org.springframework.security.crypto.bcrypt.BCrypt;
class VerifyAccounts {
  public static void main(String[] args) {
    try {
      var console = Objects.requireNonNull(System.console());
      var user = console.readLine("H2 principal: ");
      var pass = console.readPassword("H2 password: ");
      try (var db = DriverManager.getConnection("jdbc:h2:file:" + args[0] +
          ";IFEXISTS=TRUE;ACCESS_MODE_DATA=r", user, new String(pass));
           var stmt = db.createStatement()) {
        Arrays.fill(pass, (char)0);
        var groups = new TreeMap<String,Integer>();
        int owners = 0;
        try (var rows = stmt.executeQuery("select username,password,role,active,temporary_password from admins")) {
          while (rows.next()) {
            String hash = rows.getString(2), role = rows.getString(3);
            boolean active = rows.getBoolean(4), temporary = rows.getBoolean(5);
            if (hash == null || !hash.matches("\\$2[aby]\\$[0-9]{2}\\$[./A-Za-z0-9]{53}"))
              throw new IllegalStateException();
            if ("admin".equalsIgnoreCase(rows.getString(1)) && BCrypt.checkpw("admin", hash))
              throw new IllegalStateException();
            if (active && !temporary && "SUPER_ADMIN".equals(role)) owners++;
            groups.merge(role + " active=" + active + " temporary=" + temporary, 1, Integer::sum);
          }
        }
        if (owners == 0) throw new IllegalStateException();
        System.out.println(groups);
      }
    } catch (Exception failure) {
      System.err.println("Account gate failed; keep activation blocked.");
      System.exit(1);
    }
  }
}
JAVA
java -cp "$A/*" "$A/VerifyAccounts.java" "$T/data/mydb"
~~~

Compare the counts with a fresh authenticated staging roster at freeze, including disabled accounts. Any discrepancy, unexpected hash format, enabled default login or failed default-password check blocks activation.

## Activation after explicit authorization

1. Keep writes closed. Install the reviewed managed unit only after the legacy process has exited. Install the sealed env, guard and exact sudoers policy. Complete the seal and port checks in the host procedure. Install the reviewed vhost, validate nginx -t and gracefully reload. Keep the approved legacy configuration immediately recoverable.
2. Remove the literal deploy interlock by reviewed promotion. Enable PRODUCTION_PIPELINE_ENABLED, PRODUCTION_BACKEND_ENABLED and PRODUCTION_INFRA_READY while keeping automatic push deployment disabled. Verify the exact main SHA before dispatch from an authenticated operator workstation.

~~~bash
set -eu
repo=damjanstojcev4/EKE-Web
test "$(gh api repos/$repo/git/ref/heads/main --jq .object.sha)" = "${APPROVED_MAIN_SHA:?}"
gh workflow run deploy-production.yml -R "$repo" --ref main -f components=combined
gh run list -R "$repo" --workflow deploy-production.yml --branch main --event workflow_dispatch --limit 3
~~~

Select the new dispatch ID from this window. Confirm its SHA and first attempt, approve the environment, then verify the unit and public marker.

~~~bash
test "$(gh run view "$RUN_ID" -R "$repo" --json headSha --jq .headSha)" = "$APPROVED_MAIN_SHA"
gh run watch "$RUN_ID" -R "$repo" --exit-status
test "$(curl -fsS https://ekebitola.org/release-id.txt)" = "$APPROVED_MAIN_SHA-$RUN_ID-1"
curl -fsS https://ekebitola.org/api/projects/ >/dev/null
curl -fsS https://ekebitola.org/api/news/homepage >/dev/null
~~~

On the VPS run sudo -u eke-production sudo -n /usr/local/sbin/eke-production-backend-control running and verify the 18082 listener and both release pointers. Check HTTP and www redirects, canonical URLs, sitemap, robots, deep links, legacy URLs, cookie security, invalid-session rejection, production SUPER_ADMIN and lower-role permissions. Compare representative authorized/private and public image/PDF bytes to the approved dataset. Reopen writes only after owner acceptance.

## First-cutover rollback

Keep maintenance active. If writes reached managed production, preserve its DB and uploads and reconcile them before selecting a rollback recovery point. Before new writes, use the untouched legacy data and web root. With the managed unit still installed and sealed, execute:

~~~bash
set -eu
sudo -u eke-production sudo -n /usr/local/sbin/eke-production-backend-control stop
test "$(systemctl show eke-production-backend.service -p MainPID --value)" = 0
mv /etc/eke-production/cutover-approved "$B/withdrawn-seal"
~~~

Restore only the inventoried EKE unit, drop-ins and site routing from the verified window bundle. The exact copy commands depend on the signed window manifest and any shared-config changes. Never extract a historical shared Nginx configuration over unrelated changes. Confirm effective unit points to the original JAR and directory, then:

~~~bash
(cd "$B" && sha256sum -c SHA256SUMS)
# With the audited config layout, and changes to shared configs reviewed:
tar --acls --xattrs --numeric-owner -xpf "$B/legacy-config.tar" -C / etc/systemd/system/eke-production-backend.service etc/nginx/nginx.conf etc/nginx/default.d/eke.conf
systemctl daemon-reload
test "$(systemctl show eke-production-backend.service -p WorkingDirectory --value)" = /root/eke
nginx -t
systemctl start eke-production-backend.service
curl -fsS --retry 12 --retry-connrefused http://127.0.0.1:8080/api/projects/ >/dev/null
systemctl reload nginx
curl -fsS https://ekebitola.org/ >/dev/null
curl -fsS https://ekebitola.org/api/projects/ >/dev/null
~~~

Check legacy media, admin access, unrelated services and public routing before lifting maintenance. Record the recovery point and any writes since activation. Missing signed file mappings, operator access or restore evidence block execution.

## Readiness evidence on December 18

The owner approved preserving all current staging application accounts. The live protected roster contained four rows, including one active non-temporary SUPER_ADMIN, one active ADMIN and two disabled ADMIN accounts. No account showed a temporary password. The default-named account was disabled. Existing Super Admin credential authentication and protected roster access returned HTTP 200. BCrypt hash equivalence and the default-password comparison await the restored copy. Both service stops were explicitly deferred to the maintenance window. Earlier seven-account results describe a different snapshot.

GitHub ruleset 29859004 was enabled for main and staging. The production environment was created with an exact main branch policy. The legacy backend, frontend and feature-branch workflows were disabled. Repository-level legacy credentials still require ownership review and retirement. Production activation remains blocked pending the paired backups, restoration and authentication gates, production-only credentials and host readiness.
