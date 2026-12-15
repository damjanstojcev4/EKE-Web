#!/usr/bin/env bash
# All mutations are inside a disposable tree. No SSH, HTTP or real service actions.
set -euo pipefail
root=$(cd -- "$(dirname -- "$0")/../.." && pwd)
cd "$root"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
mkdir -p "$scratch/bin" "$scratch/site/_next/static" "$scratch/artifact"
export PATH="$scratch/bin:$PATH" LOG="$scratch/log" CASE=ok
export GITHUB_REF=refs/heads/main GITHUB_EVENT_NAME=workflow_dispatch
export GITHUB_SHA=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa GITHUB_RUN_ID=1 GITHUB_RUN_ATTEMPT=1
export DEPLOY_ENV=production DEPLOY_HOST=example.invalid DEPLOY_USER=eke-production
export DEPLOY_SSH_KEY=dummy DEPLOY_KNOWN_HOSTS='example.invalid ssh-ed25519 AAAA'
export FRONTEND_URL=https://ekebitola.org INFRA_READY=true PIPELINE_ENABLED=true
export PRODUCTION_COMPONENTS=combined BACKEND_ENABLED=true
export RELEASE="$GITHUB_SHA-1-1" SOURCE=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
old=cccccccccccccccccccccccccccccccccccccccc-1-1
printf index > "$scratch/site/index.html"
printf missing > "$scratch/site/404.html"
printf jar > "$scratch/artifact/app.jar"
printf '%s\n' "$SOURCE" > "$scratch/artifact/source-id"

for executable in ssh scp; do
  cat > "$scratch/bin/$executable" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ "$*" == *'StrictHostKeyChecking=yes'* && "$*" == *'GlobalKnownHostsFile=/dev/null'* ]]
[[ "$*" == *'eke-production@example.invalid'* && "$*" != *eke-staging* ]]
printf '%s %s\n' "${0##*/}" "$*" >> "$LOG"
MOCK
done
cat > "$scratch/bin/git" <<'MOCK'
#!/usr/bin/env bash
[[ "$*" == "rev-parse $GITHUB_SHA:Backend/ece-website" ]] || exit 99
echo "$SOURCE"
MOCK
chmod +x "$scratch/bin/"*
run_release() { bash deploy/release.sh "$scratch/site" "$scratch/artifact"; }
reject_release() {
  : > "$LOG"
  if run_release > "$scratch/output" 2>&1; then exit 1; fi
  [[ ! -s "$LOG" ]]
}
GITHUB_REF=refs/heads/staging reject_release
GITHUB_EVENT_NAME=push reject_release
GITHUB_EVENT_NAME=push PRODUCTION_AUTO_DEPLOY_ENABLED=true PRODUCTION_COMPONENTS=frontend reject_release
GITHUB_EVENT_NAME=push PRODUCTION_AUTO_DEPLOY_ENABLED=true PIPELINE_ENABLED=false reject_release
GITHUB_EVENT_NAME=push PRODUCTION_AUTO_DEPLOY_ENABLED=true INFRA_READY=false reject_release
GITHUB_RUN_ATTEMPT=2 reject_release
INFRA_READY=false reject_release
PIPELINE_ENABLED=false reject_release
DEPLOY_USER=eke-staging reject_release
FRONTEND_URL=https://preview.ekebitola.org reject_release
DEPLOY_KNOWN_HOSTS='another.invalid ssh-ed25519 AAAA' reject_release
PRODUCTION_COMPONENTS=invalid reject_release
BACKEND_ENABLED=false reject_release
printf '%040d\n' 0 > "$scratch/artifact/source-id"
reject_release
printf '%s\n' "$SOURCE" > "$scratch/artifact/source-id"
for mode in frontend backend combined; do
  : > "$LOG"
  PRODUCTION_COMPONENTS="$mode" run_release
  if [[ "$mode" == backend ]]; then
    if grep -q 'site.tar.gz' "$LOG"; then exit 1; fi
  else
    grep -q 'site.tar.gz' "$LOG"
  fi
  if [[ "$mode" == frontend ]]; then
    if grep -q 'app.jar' "$LOG"; then exit 1; fi
  else
    grep -q 'app.jar' "$LOG"
  fi
done
: > "$LOG"
GITHUB_EVENT_NAME=push PRODUCTION_AUTO_DEPLOY_ENABLED=true run_release
grep -q 'site.tar.gz' "$LOG"
grep -q 'app.jar' "$LOG"
echo 'Production push and dispatch gates, host pin, source identity and component transfer passed.'

# Redirect fixed paths only in disposable copies, then exercise the real activation logic.
sed -e 's|^base=/srv/eke-production$|base="$BASE"|' \
    -e 's|^api=/srv/eke-production-backend$|api="$BASE-backend"|' \
    deploy/production/activate-release.sh > "$scratch/activate.sh"
export REAL_FLOCK REAL_ID REAL_MV
REAL_FLOCK=$(command -v flock || true)
REAL_ID=$(command -v id)
REAL_MV=$(command -v mv)
cat > "$scratch/bin/id" <<'MOCK'
#!/usr/bin/env bash
case "$*" in
  -un) echo eke-production;;
  '-u eke-production-backend') echo 1500;;
  '-g eke-production-backend') echo 1500;;
  *) exec "$REAL_ID" "$@";;
esac
MOCK
cat > "$scratch/bin/flock" <<'MOCK'
#!/usr/bin/env bash
[[ "$*" == '-n 9' && "$CASE" != lock ]] || exit 1
if [[ -n "$REAL_FLOCK" ]]; then exec "$REAL_FLOCK" "$@"; fi
MOCK
cat > "$scratch/bin/mv" <<'MOCK'
#!/usr/bin/env bash
if [[ "$CASE" == frontend-rename && "${*: -1}" == "$BASE/current" && "$*" == *-new* ]]; then exit 1; fi
exec "$REAL_MV" "$@"
MOCK
cat > "$scratch/bin/sudo" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ $# == 3 && "$1" == -n && "$2" == /usr/local/sbin/eke-production-backend-control ]]
case "$3" in
  check) [[ "$CASE" != invalid-unit ]];;
  idle) [[ $(cat "$STATE") == inactive ]];;
  running) [[ $(cat "$STATE") == active && "$CASE" != invalid-runtime ]];;
  restart)
    printf '%s\n' 'restart eke-production-backend.service' >> "$LOG"
    candidate=$(cat "$BASE-backend/current/app.jar")
    if [[ "$CASE" == startup && "$candidate" == jar || "$CASE" == rollback-failure ]]; then
      echo failed > "$STATE"; exit 1
    fi
    echo active > "$STATE";;
  stop) printf '%s\n' 'stop eke-production-backend.service' >> "$LOG"; echo inactive > "$STATE";;
  *) exit 99;;
esac
MOCK
cat > "$scratch/bin/curl" <<'MOCK'
#!/usr/bin/env bash
set -eu
case "${*: -1}" in
  'https://ekebitola.org/release-id.txt?release='*)
    marker=$(cat "$BASE/current/release-id.txt")
    if [[ "$CASE" == frontend-health && "$marker" == "$RELEASE" ]]; then exit 22; fi
    printf '%s' "$marker";;
  'http://127.0.0.1:18082/api/projects/'|'https://ekebitola.org/api/projects/'|'https://ekebitola.org/api/news/homepage')
    if [[ "$CASE" == health && $(cat "$BASE-backend/current/app.jar") == jar ]]; then echo 302; else echo 200; fi;;
  'https://ekebitola.org/') echo 200;;
  *) exit 99;;
esac
MOCK
printf '#!/usr/bin/env bash\nexit 0\n' > "$scratch/bin/sleep"
chmod +x "$scratch/bin/"*

fixture() {
  export BASE="$scratch/$1" STATE="$scratch/$1.state"
  CASE=ok
  : > "$LOG"
  mkdir -p "$BASE/releases/$old" "$BASE/incoming/$RELEASE" "$BASE-backend/releases/$old" \
    "$BASE-backend/data" "$BASE-backend/uploads" "$BASE-staging/backend" "$BASE-legacy"
  printf old > "$BASE/releases/$old/index.html"
  printf '%s\n' "$old" > "$BASE/releases/$old/release-id.txt"
  printf old > "$BASE-backend/releases/$old/app.jar"
  printf '%040d\n' 0 > "$BASE-backend/releases/$old/source-id"
  printf persistent > "$BASE-backend/data/mydb.mv.db"
  printf persistent > "$BASE-backend/uploads/sample.pdf"
  printf persistent > "$BASE-staging/backend/app.jar"
  printf persistent > "$BASE-legacy/app.jar"
  ln -s "$BASE/releases/$old" "$BASE/current"
  ln -s "$BASE-backend/releases/$old" "$BASE-backend/current"
  echo active > "$STATE"
  tar -czf "$BASE/incoming/$RELEASE/site.tar.gz" -C "$scratch/site" .
  cp "$scratch/artifact/app.jar" "$BASE/incoming/$RELEASE/"
  site_hash=$(sha256sum < "$BASE/incoming/$RELEASE/site.tar.gz"); site_hash=${site_hash%% *}
  jar_hash=$(sha256sum < "$BASE/incoming/$RELEASE/app.jar"); jar_hash=${jar_hash%% *}
}
attempt() { bash "$scratch/activate.sh" "$RELEASE" "$1" "$2" "$3" "$GITHUB_EVENT_NAME"; }
preserved() {
  for path in "$BASE-backend/data/mydb.mv.db" "$BASE-backend/uploads/sample.pdf" \
      "$BASE-staging/backend/app.jar" "$BASE-legacy/app.jar"; do
    [[ $(cat "$path") == persistent ]]
  done
}
pointers() {
  [[ $(readlink -- "$BASE/current") == "$BASE/releases/$1" &&
     $(readlink -- "$BASE-backend/current") == "$BASE-backend/releases/$2" ]]
  preserved
}
rejected() {
  if attempt "$site_hash" "$jar_hash" "$SOURCE" > "$scratch/output" 2>&1; then exit 1; fi
}
fixture frontend
attempt "$site_hash" - -
pointers "$RELEASE" "$old"
test ! -s "$LOG"
fixture backend
attempt - "$jar_hash" "$SOURCE"
pointers "$old" "$RELEASE"
[[ $(cat "$LOG") == 'restart eke-production-backend.service' ]]
fixture combined
GITHUB_EVENT_NAME=push attempt "$site_hash" "$jar_hash" "$SOURCE"
pointers "$RELEASE" "$RELEASE"
[[ $(cat "$LOG") == 'restart eke-production-backend.service' ]]
fixture unchanged
printf '%s\n' "$SOURCE" > "$BASE-backend/releases/$old/source-id"
attempt "$site_hash" "$jar_hash" "$SOURCE"
pointers "$RELEASE" "$old"
test ! -s "$LOG"
for failure in invalid-unit invalid-runtime lock tamper; do
  fixture "$failure"
  CASE="$failure"
  if [[ "$CASE" == tamper ]]; then printf tampered > "$BASE/incoming/$RELEASE/app.jar"; fi
  rejected
  pointers "$old" "$old"
  test ! -s "$LOG"
done
for failure in startup frontend-health frontend-rename health rollback-failure; do
  fixture "$failure"
  CASE="$failure"
  rejected
  pointers "$old" "$old"
  [[ $(grep -xc 'restart eke-production-backend.service' "$LOG") == 2 ]]
  if [[ "$CASE" == rollback-failure ]]; then
    grep -q 'ROLLBACK FAILED' "$scratch/output"
  else
    grep -q 'Previous application releases verified' "$scratch/output"
  fi
done
for first in success failure; do
  fixture "first-$first"
  unlink "$BASE/current"
  unlink "$BASE-backend/current"
  echo inactive > "$STATE"
  if GITHUB_EVENT_NAME=push attempt "$site_hash" "$jar_hash" "$SOURCE"; then exit 1; fi
  [[ ! -L "$BASE/current" && ! -L "$BASE-backend/current" && ! -s "$LOG" ]]
  if attempt "$site_hash" - -; then exit 1; fi
  if [[ "$first" == success ]]; then
    attempt "$site_hash" "$jar_hash" "$SOURCE"
    pointers "$RELEASE" "$RELEASE"
  else
    CASE=frontend-health
    rejected
    [[ ! -L "$BASE/current" && ! -L "$BASE-backend/current" && $(cat "$STATE") == inactive ]]
    grep -qx 'stop eke-production-backend.service' "$LOG"
    grep -q 'Operator must restore legacy' "$scratch/output"
    preserved
  fi
done
echo 'Production first and subsequent releases, checksum, locking, isolation, health and rollback passed.'
