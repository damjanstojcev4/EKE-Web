#!/usr/bin/env bash
# Receives the same immutable release layout used by staging. Runs as eke-production.
set -euo pipefail
umask 022
[[ $# == 5 ]]
release=$1 site_hash=$2 jar_hash=$3 source_id=$4 event=$5
base=/srv/eke-production
api=/srv/eke-production-backend
url=https://ekebitola.org
guard=/usr/local/sbin/eke-production-backend-control
release_pattern='[a-f0-9]{40}-[0-9]+-[0-9]+'
[[ "$release" =~ ^$release_pattern$ && "$site_hash" =~ ^(-|[a-f0-9]{64})$ ]]
[[ "$event" == workflow_dispatch || "$event" == push ]]
if [[ "$jar_hash" == - ]]; then
  [[ "$site_hash" != - && "$source_id" == - ]]
else
  [[ "$jar_hash" =~ ^[a-f0-9]{64}$ && "$source_id" =~ ^[a-f0-9]{40}$ ]]
fi
[[ "$(id -un)" == eke-production ]]
incoming="$base/incoming/$release"
for directory in "$base" "$base/releases" "$base/incoming" "$api" "$api/releases" "$incoming"; do
  [[ -d "$directory" && "$(realpath -e -- "$directory")" == "$directory" ]]
done
exec 9>>"$base/deploy.lock"
flock -n 9 || { echo 'Another production activation holds the lock' >&2; exit 1; }

control() { sudo -n "$guard" "$1"; }
previous_release() {
  local parent=$1 target
  if [[ -L "$parent/current" ]]; then
    target=$(readlink -- "$parent/current") || return 1
    [[ "$target" =~ ^$parent/releases/$release_pattern$ && -d "$target" &&
       "$(realpath -e -- "$target")" == "$target" ]] || return 1
    printf '%s\n' "$target"
  else
    [[ ! -e "$parent/current" ]]
  fi
}
previous_site=$(previous_release "$base")
previous_api=$(previous_release "$api")
control check
if [[ -z "$previous_site" && -z "$previous_api" ]]; then
  [[ "$event" == workflow_dispatch ]] || { echo 'The first production release requires manual dispatch' >&2; exit 1; }
  [[ "$site_hash" != - && "$jar_hash" != - ]] || { echo 'The first production release must be combined' >&2; exit 1; }
  control idle
else
  [[ -n "$previous_site" && -n "$previous_api" ]] || { echo 'Incomplete release pointers require operator review' >&2; exit 1; }
  control running
  [[ "$(cat "$previous_site/release-id.txt")" == "${previous_site##*/}" ]]
  [[ -s "$previous_api/app.jar" && ! -L "$previous_api/app.jar" &&
     "$(cat "$previous_api/source-id")" =~ ^[a-f0-9]{40}$ ]]
fi

verify_file() {
  local file=$1 digest=$2 actual
  [[ -f "$file" && -s "$file" && ! -L "$file" ]] || return 1
  actual=$(sha256sum < "$file") && [[ "${actual%% *}" == "$digest" ]]
}
if [[ "$site_hash" != - ]]; then
  verify_file "$incoming/site.tar.gz" "$site_hash"
  mkdir -m 0755 -- "$base/releases/$release"
  tar -xzf "$incoming/site.tar.gz" --no-same-owner --no-same-permissions -C "$base/releases/$release"
  [[ -s "$base/releases/$release/index.html" && -s "$base/releases/$release/404.html" &&
     "$(cat "$base/releases/$release/release-id.txt")" == "$release" ]]
fi
backend_changed=false
if [[ "$jar_hash" != - ]]; then
  verify_file "$incoming/app.jar" "$jar_hash"
  if [[ -z "$previous_api" || "$(cat "$previous_api/source-id")" != "$source_id" ]]; then
    mkdir -m 0750 -- "$api/releases/$release"
    install -m 0640 -- "$incoming/app.jar" "$api/releases/$release/app.jar"
    printf '%s\n' "$source_id" > "$api/releases/$release/source-id"
    chmod 0640 "$api/releases/$release/source-id"
    backend_changed=true
  fi
fi

http_200() {
  local status
  status=$(curl -q --noproxy '*' --silent --show-error --max-time 5 -o /dev/null -w '%{http_code}' "$1") && [[ "$status" == 200 ]]
}
backend_ready() {
  control running && http_200 http://127.0.0.1:18082/api/projects/ &&
    http_200 "$url/api/projects/" && http_200 "$url/api/news/homepage"
}
frontend_ready() {
  local marker
  marker=$(curl -q --noproxy '*' --fail --silent --show-error --max-time 5 "$url/release-id.txt?release=$1") &&
    [[ "$marker" == "$1" ]] && http_200 "$url/"
}
wait_for() {
  local attempts=$1 attempt
  shift
  for ((attempt=1; attempt<=attempts; attempt++)); do
    if "$@"; then return 0; fi
    if (( attempt < attempts )); then sleep 3; fi
  done
  return 1
}
activate() {
  local parent=$1 target=$2 link="$1/.activate-$release-$3"
  ln -s -- "$target" "$link" || return 1
  if ! mv -Tf -- "$link" "$parent/current"; then unlink -- "$link"; return 1; fi
}
points_to_new() { [[ "$(readlink -- "$1/current" 2>/dev/null)" == "$1/releases/$release" ]]; }
rollback() {
  local status=$? failed=false
  trap - EXIT
  trap '' HUP INT TERM
  if (( status == 0 )); then return; fi
  echo 'Production activation failed; restoring application release pointers.' >&2
  if points_to_new "$base"; then
    if [[ -n "$previous_site" ]]; then
      activate "$base" "$previous_site" rollback || failed=true
    else
      unlink -- "$base/current" || failed=true
    fi
  fi
  if points_to_new "$api"; then
    if [[ -n "$previous_api" ]]; then
      if activate "$api" "$previous_api" rollback; then
        control restart && wait_for 12 backend_ready || failed=true
      else
        failed=true
      fi
    else
      control stop && control idle && unlink -- "$api/current" || failed=true
    fi
  elif [[ -n "$previous_api" ]]; then
    wait_for 4 backend_ready || failed=true
  fi
  if [[ -n "$previous_site" ]]; then
    wait_for 4 frontend_ready "${previous_site##*/}" || failed=true
  fi
  if [[ "$failed" == true ]]; then
    echo 'ROLLBACK FAILED: production operator action required. Release files retained.' >&2
  elif [[ -z "$previous_site" ]]; then
    echo 'Managed release reverted. Operator must restore legacy service and routing before reopening traffic.' >&2
  else
    echo 'Previous application releases verified. Database and uploads retain their current state.' >&2
  fi
  exit "$status"
}
trap rollback EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

if [[ "$backend_changed" == true ]]; then
  activate "$api" "$api/releases/$release" new
  control restart
fi
wait_for 12 backend_ready
if [[ "$site_hash" != - ]]; then
  activate "$base" "$base/releases/$release" new
  wait_for 6 frontend_ready "$release"
else
  wait_for 6 frontend_ready "${previous_site##*/}"
fi
echo "Verified production release $release (backend changed: $backend_changed)"
