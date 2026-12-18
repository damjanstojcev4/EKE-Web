#!/usr/bin/env bash
set -euo pipefail
# Called only by a trusted branch deployment job, never by PR CI.
[[ "${INFRA_READY:-}" == true ]] || { echo 'Infrastructure has not been approved'; exit 1; }
case "${DEPLOY_ENV:-}" in
  staging)
    [[ "${GITHUB_REF:-}" == refs/heads/staging ]]
    [[ "${GITHUB_EVENT_NAME:-}" == push || "${GITHUB_EVENT_NAME:-}" == workflow_dispatch ]]
    ;;
  production)
    [[ "${GITHUB_REF:-}" == refs/heads/main && "${PIPELINE_ENABLED:-}" == true ]] || exit 1
    [[ "${GITHUB_EVENT_NAME:-}" == workflow_dispatch ||
       ( "${GITHUB_EVENT_NAME:-}" == push && "${PRODUCTION_AUTO_DEPLOY_ENABLED:-}" == true ) ]] || {
      echo 'Production deployment event is not approved' >&2; exit 1;
    }
    ;;
  *) exit 1;;
esac
: "${DEPLOY_HOST:?}" "${DEPLOY_USER:?}" "${DEPLOY_SSH_KEY:?}" "${DEPLOY_KNOWN_HOSTS:?}" "${FRONTEND_URL:?}"
[[ "$DEPLOY_HOST" =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ ]]
[[ "$DEPLOY_USER" =~ ^[a-z_][a-z0-9_-]*$ && "$DEPLOY_USER" != root ]]
[[ "$FRONTEND_URL" =~ ^https://[a-zA-Z0-9][a-zA-Z0-9.-]*(:[0-9]+)?$ ]]
[[ "${GITHUB_SHA:-}" =~ ^[a-f0-9]{40}$ ]]
[[ "${GITHUB_RUN_ID:-}" =~ ^[0-9]+$ && "${GITHUB_RUN_ATTEMPT:-}" == 1 ]]
site="${1:?}" backend="${2:?}"
release="$GITHUB_SHA-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
base="/srv/eke-$DEPLOY_ENV"
frontend_enabled=true
backend_enabled=false
if [[ "$DEPLOY_ENV" == production ]]; then
  [[ "$DEPLOY_USER" == eke-production && "$FRONTEND_URL" == https://ekebitola.org ]]
  [[ "$GITHUB_EVENT_NAME" != push || "${PRODUCTION_COMPONENTS:-}" == combined ]]
  case "${PRODUCTION_COMPONENTS:-}" in
    frontend) ;;
    backend) frontend_enabled=false; backend_enabled=true ;;
    combined) backend_enabled=true ;;
    *) echo 'Invalid production components' >&2; exit 1 ;;
  esac
else
  [[ "$DEPLOY_USER" == eke-staging ]]
  if [[ "$GITHUB_EVENT_NAME" == push || "${BACKEND_REQUESTED:-}" == true ]]; then backend_enabled=true; fi
fi
[[ "$backend_enabled" == false || "${BACKEND_ENABLED:-}" == true ]] || {
  echo "$DEPLOY_ENV backend activation is disabled" >&2; exit 1;
}
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
printf '%s\n' "$DEPLOY_SSH_KEY" > "$scratch/key"
printf '%s\n' "$DEPLOY_KNOWN_HOSTS" > "$scratch/known_hosts"
chmod 600 "$scratch/key" "$scratch/known_hosts"
options=(-F /dev/null -i "$scratch/key" -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes
  -o "UserKnownHostsFile=$scratch/known_hosts" -o GlobalKnownHostsFile=/dev/null -o ConnectTimeout=15 -o ClearAllForwardings=yes)
ssh-keygen -F "$DEPLOY_HOST" -f "$scratch/known_hosts" >/dev/null
remote="$DEPLOY_USER@$DEPLOY_HOST"
site_hash=- jar_hash=- source_id=-
if [[ "$frontend_enabled" == true ]]; then
  [[ -s "$site/index.html" && -s "$site/404.html" && -d "$site/_next/static" ]]
  test -z "$(find "$site" ! -type d ! -type f -print -quit)"
  printf '%s\n' "$release" > "$site/release-id.txt"
  tar --hard-dereference -C "$site" -czf "$scratch/site.tar.gz" .
  site_hash=$(sha256sum < "$scratch/site.tar.gz"); site_hash=${site_hash%% *}
fi
if [[ "$backend_enabled" == true ]]; then
  test -s "$backend/app.jar"
  source_id=$(git rev-parse "$GITHUB_SHA:Backend/ece-website")
  [[ "$source_id" =~ ^[a-f0-9]{40}$ && "$(cat "$backend/source-id")" == "$source_id" ]]
  jar_hash=$(sha256sum < "$backend/app.jar"); jar_hash=${jar_hash%% *}
fi

# Fixed paths; environment-specific Unix users must have no access to the other environment.
ssh "${options[@]}" "$remote" "test -d '$base/incoming' && test ! -L '$base' && test ! -L '$base/incoming' && mkdir '$base/incoming/$release'"
if [[ "$frontend_enabled" == true ]]; then
  scp "${options[@]}" "$scratch/site.tar.gz" "$remote:$base/incoming/$release/site.tar.gz"
fi
if [[ "$backend_enabled" == true ]]; then
  scp "${options[@]}" "$backend/app.jar" "$remote:$base/incoming/$release/app.jar"
fi
if [[ "$DEPLOY_ENV" == production ]]; then
  # The installed root guard owns production service actions.
  ssh "${options[@]}" "$remote" "bash -s -- '$release' '$site_hash' '$jar_hash' '$source_id' '$GITHUB_EVENT_NAME'" < deploy/production/activate-release.sh
  exit
fi
if [[ -s "$site/projects/details/index.html" ]]; then
  # Operator-only readiness helper; never put it in the public static export.
  scp "${options[@]}" "$(dirname "$0")/staging/check-project-details.py" "$remote:$base/incoming/$release/check-project-details.py"
fi
ssh "${options[@]}" "$remote" "bash -s -- staging '$release' '$FRONTEND_URL' '$site_hash' '$jar_hash' '$source_id'" < deploy/activate-release.sh
