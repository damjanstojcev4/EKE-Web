#!/usr/bin/env bash
# Offline provenance fixtures. Only mock tools are called.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
mkdir "$scratch/bin"
export PATH="$scratch/bin:$PATH"
export GITHUB_EVENT_NAME=workflow_dispatch GITHUB_RUN_ATTEMPT=1
export REPOSITORY_OWNER=owner GITHUB_ACTOR=owner TRIGGERING_ACTOR=owner
export GITHUB_REPOSITORY=owner/eke GITHUB_REF=refs/heads/main
export GITHUB_SHA=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
export DEPLOYED_SHA=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
export TARGET=staging MODE=deploy SOURCE_SHA= STAGING_RUN_ID=
export GITHUB_OUTPUT="$scratch/output"

cat > "$scratch/bin/git" <<'MOCK'
#!/usr/bin/env bash
set -eu
case "$1" in
  cat-file) echo commit ;;
  fetch) ;;
  rev-parse) echo "$GITHUB_SHA" ;;
  merge-base)
    [[ "$2" == --is-ancestor && "${DENY_ANCESTRY:-}" != "$3" ]]
    ;;
  *) exit 99 ;;
esac
MOCK
cat > "$scratch/bin/curl" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ "${*: -1}" == https://ekebitola.org/release-id.txt ]]
echo "$DEPLOYED_SHA-9-1"
MOCK
cat > "$scratch/bin/gh" <<'MOCK'
#!/usr/bin/env bash
set -eu
case "$*" in
  'api repos/owner/eke/actions/runs/17')
    printf '{"workflow_id":123,"event":"workflow_dispatch","run_attempt":1,"conclusion":"success","head_branch":"main","head_repository":{"full_name":"owner/eke"},"display_title":"Deploy EKE · staging · deploy"}\n'
    ;;
  'api repos/owner/eke/actions/workflows/deploy-eke.yml --jq .id') echo 123 ;;
  'api repos/owner/eke/actions/runs/17/jobs')
    printf '{"jobs":[{"name":"deploy","conclusion":"%s"}]}\n' "${STAGING_DEPLOY_RESULT:-success}"
    ;;
  'run download 17 -R owner/eke --name staging-release --dir '*)
    printf 'staging\n%s\n%s-17-1\n%s\n%064d\n' "$GITHUB_SHA" "$GITHUB_SHA" "$GITHUB_SHA" 0 > "${*: -1}/release-manifest"
    ;;
  *) exit 99 ;;
esac
MOCK
chmod +x "$scratch/bin/"*
resolve() { : > "$GITHUB_OUTPUT"; bash "$root/deploy/resolve-release.sh"; }
reject() {
  if resolve > "$scratch/rejection" 2>&1; then echo 'Expected the release to be rejected' >&2; exit 1; fi
  [[ ! -s "$GITHUB_OUTPUT" ]]
}
resolve
grep -Fx "sha=$GITHUB_SHA" "$GITHUB_OUTPUT"
SOURCE_SHA=main reject
GITHUB_REF=refs/heads/feature reject
GITHUB_RUN_ATTEMPT=2 reject
TRIGGERING_ACTOR=other reject
TARGET=production resolve
grep -Fx "previous_release=$DEPLOYED_SHA-9-1" "$GITHUB_OUTPUT"
TARGET=production GITHUB_REF=refs/heads/staging reject
TARGET=production DENY_ANCESTRY="$DEPLOYED_SHA" reject
TARGET=production MODE=promote STAGING_RUN_ID=17 resolve
grep -Fx 'staged_run=17' "$GITHUB_OUTPUT"
TARGET=production MODE=promote STAGING_RUN_ID=17 STAGING_DEPLOY_RESULT=skipped reject
TARGET=staging MODE=promote STAGING_RUN_ID=17 reject
echo 'Manual branch, owner, hotfix ancestry and promotion provenance checks passed.'
