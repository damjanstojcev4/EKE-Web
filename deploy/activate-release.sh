#!/usr/bin/env bash
# Runs on the VPS as the environment's non-root deployment user.
set -euo pipefail
umask 022
[[ $# == 6 || $# == 7 ]]
environment=$1 release=$2 url=$3 site_hash=$4 jar_hash=$5 source_id=$6
expected_previous=${7:-}
case "$environment" in
  staging) port=18081;;
  production)
    port=18082
    [[ "$url" == https://ekebitola.org && "$expected_previous" =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]
    ;;
  *) exit 1;;
esac
[[ "$release" =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]
[[ "$url" =~ ^https://[a-zA-Z0-9][a-zA-Z0-9.-]*(:[0-9]+)?$ ]]
[[ "$site_hash" =~ ^[a-f0-9]{64}$ ]]
if [[ "$jar_hash" == - ]]; then
  [[ "$source_id" == - ]]
else
  [[ "$jar_hash" =~ ^[a-f0-9]{64}$ && "$source_id" =~ ^[a-f0-9]{40}$ ]]
fi
base="/srv/eke-$environment"
api="$base-backend"
unit="eke-$environment-backend.service"
guard=/usr/local/sbin/eke-production-backend-control
prepare=/usr/local/sbin/eke-production-prepare-backend
if [[ -n "$expected_previous" ]]; then
  [[ "$(id -un)" == "eke-$environment" && "$jar_hash" != - ]]
fi
for directory in "$base" "$base/releases" "$base/incoming"; do
  test -d "$directory" && test ! -L "$directory"
done
exec 9>>"$base/deploy.lock"
flock -n 9 || { echo 'Another deployment holds the lock'; exit 1; }
journal="$base/deployment-in-progress"
[[ ! -e "$journal" && ! -L "$journal" ]] || {
  echo 'A previous activation was interrupted. Verify both pointers before clearing deployment-in-progress.' >&2
  exit 1
}
incoming="$base/incoming/$release"
test -d "$incoming" && test ! -L "$incoming"
verify_payload() {
  local file=$1 digest=$2 actual
  [[ -f "$file" && -s "$file" && ! -L "$file" ]] || return 1
  actual=$(sha256sum < "$file") && [[ "${actual%% *}" == "$digest" ]]
}
verify_payload "$incoming/site.tar.gz" "$site_hash"
# Validate old pointers before changing anything. Existing directories are never overwritten.
previous_site=$(readlink "$base/current" || true)
previous_api=''
validate_previous() {
  local previous="$1" parent="$2"
  [[ -z "$previous" ]] || {
    [[ "$previous" == "$parent/releases/"* ]] && test -d "$previous" &&
      [[ "$(realpath -e -- "$previous")" == "$previous" ]]
  }
}
[[ ! -e "$base/current" || -L "$base/current" ]]
validate_previous "$previous_site" "$base"
if [[ "$environment" == production ]]; then
  [[ "$previous_site" == "$base/releases/$expected_previous" &&
     "$(cat "$previous_site/release-id.txt")" == "$expected_previous" ]]
  sudo -n "$guard" running
fi
if [[ "$jar_hash" != - ]]; then
  for directory in "$api" "$api/releases"; do test -d "$directory" && test ! -L "$directory"; done
  [[ ! -e "$api/current" || -L "$api/current" ]]
  previous_api=$(readlink "$api/current" || true)
  validate_previous "$previous_api" "$api"
  if [[ "$environment" == production ]]; then
    [[ -n "$previous_api" && -s "$previous_api/app.jar" && ! -L "$previous_api/app.jar" &&
       "$(cat "$previous_api/source-id")" =~ ^[a-f0-9]{40}$ ]]
  fi
  verify_payload "$incoming/app.jar" "$jar_hash"
  for directory in "$api/data" "$api/uploads"; do
    test -d "$directory" && test ! -L "$directory"
  done
  [[ "$(systemctl show --value -p WorkingDirectory "$unit")" == "$api" ]]
  [[ "$(systemctl show --value -p Id "$unit")" == "$unit" ]]
  [[ "$(systemctl show --value -p User "$unit")" == "eke-$environment-backend" ]]
  [[ "$(systemctl show --value -p Group "$unit")" == "eke-$environment-backend" ]]
  [[ "$(systemctl show --value -p KillMode "$unit")" == control-group ]]
  [[ "$(systemctl show --value -p NeedDaemonReload "$unit")" == no ]]
  [[ "$(systemctl show --value -p ProtectHome "$unit")" == yes ]]
  [[ "$(systemctl show --value -p ProtectSystem "$unit")" == strict ]]
  [[ "$(systemctl show --value -p ReadWritePaths "$unit")" == "$api/data $api/uploads" ]]
  start=$(systemctl show --value -p ExecStart "$unit")
  if [[ "$environment" == staging ]]; then
    case "$start" in
    "{ path=/usr/bin/java ; argv[]=/usr/bin/java -jar $api/current/app.jar ; "*|\
    "{ path=/usr/bin/java ; argv[]=/usr/bin/java -Duser.dir=$api -jar $api/current/app.jar ; "*) ;;
    *) echo 'Unexpected staging backend start command' >&2; exit 1 ;;
    esac
  fi
  hooks=$(systemctl show --value -p ExecCondition -p ExecStartPre -p ExecStartPost -p ExecStop -p ExecStopPost -p ConsistsOf \
    -p BoundBy -p RequiredBy -p RequisiteOf -p PropagatesStopTo -p ConflictedBy -p OnFailure -p OnSuccess "$unit")
  [[ -z "$hooks" ]]
  conflicts=$(systemctl show --value -p Conflicts "$unit")
  [[ -z "$conflicts" || "$conflicts" == shutdown.target ]]
fi
control_backend() {
  if [[ "$environment" == production ]]; then
    sudo -n "$guard" "$1"
  else
    sudo -n systemctl "$1" "$unit"
  fi
}
unit_ready() {
  if [[ "$environment" == production ]]; then
    sudo -n "$guard" running
  else
    systemctl is-active --quiet "$unit"
  fi
}
api_ok() {
  local status
  status=$(curl -q --noproxy '*' --fail --silent --show-error --max-time 5 -o /dev/null -w '%{http_code}' "$1") &&
    [[ "$status" == 200 ]]
}
activate() {
  local parent=$1 target=$2 link="$1/.activate-$release-$3"
  ln -s -- "$target" "$link" || return 1
  if ! mv -Tf -- "$link" "$parent/current"; then unlink -- "$link"; return 1; fi
}
points_to_new() { [[ "$(readlink -- "$1/current" 2>/dev/null)" == "$1/releases/$release" ]]; }
wait_for_backend() {
  local attempt
  for ((attempt = 0; attempt < 12; attempt++)); do
    if unit_ready &&
       api_ok "http://127.0.0.1:$port/api/projects/" &&
       api_ok "$url/api/projects/" && api_ok "$url/api/news/homepage"; then
      return 0
    fi
    sleep 5
  done
  return 1
}
rollback() {
  local status=$? failed=false
  trap - EXIT
  trap '' HUP INT TERM
  if (( status != 0 )) && [[ -f "$journal" ]]; then
    echo 'Deployment failed; restoring previous release pointers.'
    if points_to_new "$base"; then
      if [[ -n "$previous_site" ]]; then
        activate "$base" "$previous_site" rollback || failed=true
      else
        unlink -- "$base/current" || failed=true
      fi
    fi
    if [[ "$jar_hash" != - ]] && points_to_new "$api"; then
      if [[ -n "$previous_api" ]]; then
        activate "$api" "$previous_api" rollback &&
          control_backend restart && wait_for_backend || failed=true
      else
        control_backend stop && unlink -- "$api/current" || failed=true
      fi
    fi
    if [[ -n "$previous_site" ]] && ! frontend_ready "${previous_site##*/}"; then failed=true; fi
    if [[ "$failed" == true ]]; then
      echo 'ROLLBACK FAILED: previous release could not be verified; operator action required' >&2
    else
      echo 'Rollback: previous application pointers retained or restored'
    fi
  fi
  if [[ "$failed" == false && -f "$journal" ]]; then unlink -- "$journal"; fi
  exit "$status"
}
trap rollback EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
frontend_ready() {
  [[ "$(curl -q --noproxy '*' --fail --silent --show-error --max-time 10 "$url/release-id.txt?release=$1" || true)" == "$1" ]] &&
    curl -q --noproxy '*' --fail --silent --show-error --max-time 10 "$url/" >/dev/null
}
printf 'release=%s\nprevious_frontend=%s\nprevious_backend=%s\n' \
  "$release" "$previous_site" "$previous_api" > "$journal"
mkdir "$base/releases/$release"
tar -xzf "$incoming/site.tar.gz" --no-same-owner --no-same-permissions -C "$base/releases/$release"
[[ -s "$base/releases/$release/index.html" && "$(cat "$base/releases/$release/release-id.txt")" == "$release" ]]
if [[ "$jar_hash" != - ]]; then
  backend_changed=false
  if [[ -z "$previous_api" || "$source_id" != "$(cat "$previous_api/source-id" 2>/dev/null)" ]]; then
    backend_changed=true
  elif [[ -n "$expected_previous" ]] && ! verify_payload "$previous_api/app.jar" "$jar_hash"; then
    # Promotion keeps the exact JAR tested and activated by the staging run.
    backend_changed=true
  fi
  if [[ "$backend_changed" == true ]]; then
    api_release="$api/releases/$release"
    # Keep the inherited runtime ACL effective even with a restrictive SSH umask or upload mode.
    mkdir -m 0750 "$api_release"
    cp "$incoming/app.jar" "$api_release/"
    printf '%s\n' "$source_id" > "$api_release/source-id"
    chmod 0640 "$api_release/app.jar" "$api_release/source-id"
    if [[ "$environment" == production ]]; then
      sudo -n "$prepare" rehearse "$release" "$jar_hash"
      verify_payload "$api_release/app.jar" "$jar_hash"
    else
      echo 'Backup: staging data stays on staging'
    fi
    activate "$api" "$api_release" new
    control_backend restart
  elif [[ "$environment" == production ]]; then
    sudo -n "$prepare" verify-backup
  else
    echo 'Backup: backend unchanged on staging'
  fi
  wait_for_backend
  echo 'Backend health: passed'
fi
echo 'Migrations: none applied; schema validation required'
activate "$base" "$base/releases/$release" new
healthy=false
for attempt in {1..6}; do
  if frontend_ready "$release"; then
    healthy=true
    break
  fi
  sleep 5
done
[[ "$healthy" == true ]]
if [[ "$environment" == staging && -s "$base/releases/$release/projects/details/index.html" ]]; then
  # A reload command can finish while old Nginx workers still serve the old routes.
  # Check an existing project, shell bytes, APIs, RSC and assets with bounded retry.
  test -s "$incoming/check-project-details.py"
  python3 "$incoming/check-project-details.py" --export-root "$base/releases/$release" --base-url "$url"
fi
echo 'Frontend health: passed'
printf 'release=%s\nfrontend_sha256=%s\nbackend_source=%s\nbackend_sha256=%s\n' \
  "$release" "$site_hash" "$source_id" "$jar_hash" > "$incoming/activated"
echo 'Rollback: not required'
echo "Activated $environment release $release"
# Keep all releases and incoming artifacts for operator-reviewed retention/rollback.
