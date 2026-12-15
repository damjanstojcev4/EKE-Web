#!/usr/bin/env bash
# Offline regression tests. Never connect to a host or use /srv.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
mkdir -p "$scratch/bin" "$scratch/site/_next/static" "$scratch/backend"
printf '#!/usr/bin/env bash\necho unexpected-network-call >&2\nexit 99\n' > "$scratch/bin/ssh"
cp "$scratch/bin/ssh" "$scratch/bin/scp"
chmod +x "$scratch/bin/"*
export PATH="$scratch/bin:$PATH"
export INFRA_READY=true DEPLOY_ENV=staging GITHUB_REF=refs/heads/main
export DEPLOY_HOST=example.invalid DEPLOY_USER=eke-staging GITHUB_EVENT_NAME=workflow_dispatch
export DEPLOY_SSH_KEY=dummy DEPLOY_KNOWN_HOSTS='example.invalid ssh-ed25519 AAAA' FRONTEND_URL=https://example.invalid
export GITHUB_SHA=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa GITHUB_RUN_ID=1 GITHUB_RUN_ATTEMPT=1
run_release() { bash deploy/release.sh "$scratch/site" "$scratch/backend"; }
expect_rejected() {
  local status=0
  run_release > "$scratch/output" 2>&1 || status=$?
  [[ "$status" != 0 && "$status" != 99 ]]
  ! grep -q unexpected-network-call "$scratch/output"
}
expect_rejected
GITHUB_REF=refs/heads/staging INFRA_READY=false expect_rejected
GITHUB_REF=refs/heads/staging DEPLOY_USER=root expect_rejected
GITHUB_REF=refs/heads/staging FRONTEND_URL='https://example.invalid/;bad' expect_rejected
GITHUB_REF=refs/heads/staging DEPLOY_ENV=production expect_rejected
export GITHUB_REF=refs/heads/staging
printf site > "$scratch/site/index.html"
printf missing > "$scratch/site/404.html"
GITHUB_REF=refs/heads/staging BACKEND_REQUESTED=true BACKEND_ENABLED=false expect_rejected
GITHUB_EVENT_NAME=push BACKEND_ENABLED=false expect_rejected
GITHUB_EVENT_NAME=pull_request expect_rejected
GITHUB_RUN_ATTEMPT=2 expect_rejected
DEPLOY_USER=eke-production expect_rejected
DEPLOY_KNOWN_HOSTS='another.invalid ssh-ed25519 AAAA' expect_rejected
echo 'Branch, readiness, user and URL guards passed.'

export MOCK_TRANSFER_LOG="$scratch/transfer.log"
for command in ssh scp; do
  cat > "$scratch/bin/$command" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ "$*" == *'StrictHostKeyChecking=yes'* && "$*" == *'GlobalKnownHostsFile=/dev/null'* ]]
[[ "$*" == *'eke-staging@example.invalid'* && "$*" != *eke-production* ]]
printf '%s %s\n' "${0##*/}" "$*" >> "$MOCK_TRANSFER_LOG"
MOCK
done
cat > "$scratch/bin/git" <<'MOCK'
#!/usr/bin/env bash
[[ "$*" == "rev-parse $GITHUB_SHA:Backend/ece-website" ]] || exit 99
echo "$GITHUB_SHA"
MOCK
chmod +x "$scratch/bin/git"
printf jar > "$scratch/backend/app.jar"
printf '%s\n' "$GITHUB_SHA" > "$scratch/backend/source-id"
BACKEND_ENABLED=true BACKEND_REQUESTED=false run_release
if grep -q 'app.jar' "$MOCK_TRANSFER_LOG"; then exit 1; fi
grep -q "'-' '-'$" "$MOCK_TRANSFER_LOG"
for event in workflow_dispatch push; do
  : > "$MOCK_TRANSFER_LOG"
  requested=false
  if [[ "$event" == workflow_dispatch ]]; then requested=true; fi
  GITHUB_EVENT_NAME="$event" BACKEND_ENABLED=true BACKEND_REQUESTED="$requested" run_release
  grep -q 'app.jar' "$MOCK_TRANSFER_LOG"
  grep -q "'$GITHUB_SHA'$" "$MOCK_TRANSFER_LOG"
done
echo 'Staging pushes select the backend automatically, and manual recovery can select frontend only.'

# The details readiness helper is transferred only for an export containing its shell.
mkdir -p "$scratch/site/projects/details"
printf shell > "$scratch/site/projects/details/index.html"
: > "$MOCK_TRANSFER_LOG"
BACKEND_ENABLED=true BACKEND_REQUESTED=true run_release
grep -q 'check-project-details.py' "$MOCK_TRANSFER_LOG"

# Real symlink/atomic rename tests require Linux (same platform as deployment).
[[ "$(uname -s)" == Linux ]] || { echo 'Activation fixtures require Linux; covered in CI.'; exit 0; }
cat > "$scratch/bin/curl" <<'MOCK'
#!/usr/bin/env bash
if [[ "${MOCK_HEALTH:-}" == fail ]]; then exit 22; fi
case "${*: -1}" in
  'http://127.0.0.1:18081/api/projects/'|'https://example.invalid/api/projects/') printf 200; exit 0;;
  'https://example.invalid/api/news/homepage')
    if [[ "${MOCK_HEALTH:-}" == redirect ]]; then printf 302; else printf 200; fi
    exit 0;;
esac
if [[ "$*" == *release-id.txt* ]]; then printf '%s\n' "$MOCK_RELEASE"; fi
MOCK
cat > "$scratch/bin/systemctl" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ "${*: -1}" == eke-staging-backend.service ]]
case "${1:-}" in
  is-active)
    [[ "$*" == 'is-active --quiet eke-staging-backend.service' ]]
    if [[ "${MOCK_HEALTH:-}" == migration_missing ]]; then
      [[ "$(readlink "$TEST_BASE-backend/current")" != "$TEST_BASE-backend/releases/$MOCK_RELEASE" ]]
    fi;;
  show)
    [[ "$2" == --value && "$3" == -p ]]
    case "$4" in
      WorkingDirectory) echo "$TEST_BASE-backend";;
      Id) echo eke-staging-backend.service;;
      User) echo "${MOCK_UNIT_USER:-eke-staging-backend}";;
      Group) echo "${MOCK_UNIT_GROUP:-eke-staging-backend}";;
      KillMode) echo control-group;;
      NeedDaemonReload) echo no;;
      ProtectHome) echo yes;;
      ProtectSystem) echo strict;;
      ReadWritePaths) echo "$TEST_BASE-backend/data $TEST_BASE-backend/uploads";;
      ExecStart)
        jar="${MOCK_JAR:-$TEST_BASE-backend/current/app.jar}"
        echo "{ path=/usr/bin/java ; argv[]=/usr/bin/java -Duser.dir=$TEST_BASE-backend -jar $jar ; ignore_errors=no ; }";;
      ExecCondition) ;;
      Conflicts) echo shutdown.target;;
      *) exit 99;;
    esac;;
  *) exit 99;;
esac
MOCK
printf '#!/usr/bin/env bash\nexit 0\n' > "$scratch/bin/sleep"
cat > "$scratch/bin/sudo" <<'MOCK'
#!/usr/bin/env bash
[[ "$*" == '-n systemctl restart eke-staging-backend.service' ||
   "$*" == '-n systemctl stop eke-staging-backend.service' ]] || exit 99
printf '%s\n' "$*" >> "$MOCK_SERVICE_LOG"
if [[ "${MOCK_HEALTH:-}" == rollback_failure && "$(readlink "$TEST_BASE-backend/current")" == "$TEST_BASE-backend/releases/old" ]]; then
  exit 1
fi
MOCK
chmod +x "$scratch/bin/"*
export MOCK_RELEASE=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-1-1
export MOCK_SERVICE_LOG="$scratch/service.log"
# Substitute ONLY the fixed base in a temporary script, keeping live paths unreachable.
export TEST_BASE="$scratch/site"
sed 's|base="/srv/eke-$environment"|base="$TEST_BASE"|' "$root/deploy/activate-release.sh" > "$scratch/activate.sh"
if bash "$scratch/activate.sh" production "$MOCK_RELEASE" https://example.invalid "$GITHUB_SHA" - -; then exit 1; fi
old_source=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
new_source=cccccccccccccccccccccccccccccccccccccccc
fixture() {
  TEST_BASE="$scratch/$1"
  export TEST_BASE
  mkdir -p "$TEST_BASE/releases/old" "$TEST_BASE/incoming/$MOCK_RELEASE" \
    "$TEST_BASE-backend/"{releases/old,data,uploads} "$scratch/payload"
  printf old > "$TEST_BASE/releases/old/index.html"
  ln -s "$TEST_BASE/releases/old" "$TEST_BASE/current"
  ln -s "$TEST_BASE-backend/releases/old" "$TEST_BASE-backend/current"
  printf '%s\n' "$old_source" > "$TEST_BASE-backend/releases/old/source-id"
  printf database > "$TEST_BASE-backend/data/mydb.mv.db"
  printf media > "$TEST_BASE-backend/uploads/photo.jpg"
  printf new > "$scratch/payload/index.html"
  printf '%s\n' "$MOCK_RELEASE" > "$scratch/payload/release-id.txt"
  tar -czf "$TEST_BASE/incoming/$MOCK_RELEASE/site.tar.gz" -C "$scratch/payload" .
  printf jar > "$TEST_BASE/incoming/$MOCK_RELEASE/app.jar"
}
activate_fixture() {
  local source=${1:--} incoming="$TEST_BASE/incoming/$MOCK_RELEASE" site_hash jar_hash=-
  site_hash=$(sha256sum < "$incoming/site.tar.gz"); site_hash=${site_hash%% *}
  if [[ "$source" != - ]]; then
    jar_hash=$(sha256sum < "$incoming/app.jar"); jar_hash=${jar_hash%% *}
  fi
  bash "$scratch/activate.sh" staging "$MOCK_RELEASE" https://example.invalid "${TEST_SITE_HASH:-$site_hash}" "$jar_hash" "$source"
}
assert_stored_data() {
  [[ $(cat "$TEST_BASE-backend/data/mydb.mv.db") == database ]]
  [[ $(cat "$TEST_BASE-backend/uploads/photo.jpg") == media ]]
}
fixture success
chmod 0600 "$TEST_BASE/incoming/$MOCK_RELEASE/app.jar"
(umask 077; MOCK_HEALTH=ok activate_fixture "$new_source")
[[ "$(readlink "$TEST_BASE/current")" == "$TEST_BASE/releases/$MOCK_RELEASE" ]]
[[ "$(readlink "$TEST_BASE-backend/current")" == "$TEST_BASE-backend/releases/$MOCK_RELEASE" ]]
[[ "$(stat -c %a "$TEST_BASE-backend/current/")" == 750 ]]
[[ "$(stat -c %a "$TEST_BASE-backend/current/app.jar")" == 640 ]]
[[ "$(stat -c %a "$TEST_BASE-backend/current/source-id")" == 640 ]]
grep -q 'restart eke-staging-backend.service' "$MOCK_SERVICE_LOG"
assert_stored_data
for failure in migration_missing rollback_failure; do
  fixture "$failure"
  # Failing project-detail readiness exercises rollback after both pointers move.
  if [[ "$failure" == rollback_failure ]]; then
    mkdir -p "$scratch/payload/projects/details"
    printf shell > "$scratch/payload/projects/details/index.html"
    tar -czf "$TEST_BASE/incoming/$MOCK_RELEASE/site.tar.gz" -C "$scratch/payload" .
    printf 'raise SystemExit(1)\n' > "$TEST_BASE/incoming/$MOCK_RELEASE/check-project-details.py"
    unlink "$scratch/payload/projects/details/index.html"
    rmdir "$scratch/payload/projects/details" "$scratch/payload/projects"
  fi
  before=$(wc -l < "$MOCK_SERVICE_LOG")
  if MOCK_HEALTH="$failure" activate_fixture "$new_source" > "$scratch/output" 2>&1; then exit 1; fi
  [[ "$(readlink "$TEST_BASE/current")" == "$TEST_BASE/releases/old" ]]
  [[ "$(readlink "$TEST_BASE-backend/current")" == "$TEST_BASE-backend/releases/old" ]]
  [[ $(wc -l < "$MOCK_SERVICE_LOG") == $((before + 2)) ]]
  if [[ "$failure" == rollback_failure ]]; then grep -q 'ROLLBACK FAILED' "$scratch/output"; fi
  assert_stored_data
done
fixture first_backend_redirect
unlink "$TEST_BASE-backend/current"
if MOCK_HEALTH=redirect activate_fixture "$new_source"; then exit 1; fi
[[ "$(readlink "$TEST_BASE/current")" == "$TEST_BASE/releases/old" ]]
[[ ! -L "$TEST_BASE-backend/current" ]]
[[ "$(tail -n 1 "$MOCK_SERVICE_LOG")" == '-n systemctl stop eke-staging-backend.service' ]]
fixture wrong_unit
before=$(wc -l < "$MOCK_SERVICE_LOG")
if MOCK_UNIT_USER=root activate_fixture "$new_source"; then exit 1; fi
if MOCK_UNIT_USER=eke-staging activate_fixture "$new_source"; then exit 1; fi
if MOCK_UNIT_GROUP=eke-staging activate_fixture "$new_source"; then exit 1; fi
if MOCK_JAR=/unrelated.jar activate_fixture "$new_source"; then exit 1; fi
[[ "$(readlink "$TEST_BASE/current")" == "$TEST_BASE/releases/old" ]]
[[ "$(readlink "$TEST_BASE-backend/current")" == "$TEST_BASE-backend/releases/old" ]]
[[ ! -e "$TEST_BASE-backend/releases/$MOCK_RELEASE" ]]
[[ "$(wc -l < "$MOCK_SERVICE_LOG")" == "$before" ]]
fixture frontend_failure
if MOCK_HEALTH=fail activate_fixture; then exit 1; fi
[[ "$(readlink "$TEST_BASE/current")" == "$TEST_BASE/releases/old" ]]
fixture unchanged
before=$(wc -l < "$MOCK_SERVICE_LOG")
MOCK_HEALTH=ok activate_fixture "$old_source"
[[ "$(readlink "$TEST_BASE-backend/current")" == "$TEST_BASE-backend/releases/old" ]]
[[ "$(wc -l < "$MOCK_SERVICE_LOG")" == "$before" ]]
fixture checksum_failure
if TEST_SITE_HASH=$(printf '%064d' 0) activate_fixture "$new_source"; then exit 1; fi
[[ ! -e "$TEST_BASE/releases/$MOCK_RELEASE" ]]
[[ "$(wc -l < "$MOCK_SERVICE_LOG")" == "$before" ]]
assert_stored_data
echo 'Checksums, scoped activation, schema-failure recovery, data preservation and unchanged-backend tests passed.'

# Once the details shell exists, readiness must run inside the existing rollback trap.
for outcome in success failure; do
  fixture "details_$outcome"
  mkdir -p "$scratch/payload/projects/details"
  printf shell > "$scratch/payload/projects/details/index.html"
  tar -czf "$TEST_BASE/incoming/$MOCK_RELEASE/site.tar.gz" -C "$scratch/payload" .
  printf 'import sys\nassert "--export-root" in sys.argv and "--base-url" in sys.argv\nraise SystemExit(%s)\n' \
    "$([[ "$outcome" == success ]] && echo 0 || echo 1)" > "$TEST_BASE/incoming/$MOCK_RELEASE/check-project-details.py"
  if [[ "$outcome" == success ]]; then
    MOCK_HEALTH=ok activate_fixture "$new_source"
    [[ "$(readlink "$TEST_BASE/current")" == "$TEST_BASE/releases/$MOCK_RELEASE" ]]
  else
    if MOCK_HEALTH=ok activate_fixture "$new_source"; then exit 1; fi
    [[ "$(readlink "$TEST_BASE/current")" == "$TEST_BASE/releases/old" ]]
    [[ "$(readlink "$TEST_BASE-backend/current")" == "$TEST_BASE-backend/releases/old" ]]
  fi
done
echo 'Project Details readiness is required and failure restores frontend/backend pointers.'
