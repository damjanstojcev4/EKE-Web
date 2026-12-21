#!/bin/bash
# Install root:root 0755 as /usr/local/sbin/eke-production-backend-control.
# This entry point is privileged. Use fixed paths, no caller environment or file arguments.
set -euo pipefail
export PATH=/usr/sbin:/usr/bin:/sbin:/bin LC_ALL=C
unset CDPATH
[[ $# == 1 ]]
action=$1
case "$action" in check|running|idle|restart|stop) ;; *) exit 1;; esac
unit=eke-production-backend.service
api=/srv/eke-production-backend
config=/etc/eke-production
fragment=/etc/systemd/system/$unit
systemctl=/usr/bin/systemctl
proc=/proc
fail() { echo 'Production backend guard rejected the cutover state, unit or runtime' >&2; exit 1; }
trap 'fail' ERR

# Seal the reviewed managed unit and env after the legacy service is stopped and the
# new configuration is loaded. Remove the seal before restoring the legacy unit.
[[ "$(stat -c '%u:%g:%a:%F' -- "$config")" == '0:0:700:directory' ]] || fail
for file in "$config/cutover-approved" "$config/backend.env"; do
  [[ "$(stat -c '%u:%g:%a:%F:%h' -- "$file")" == '0:0:600:regular file:1' ]] || fail
done
[[ "$(stat -c '%u:%g:%a:%F:%h' -- "$fragment")" == '0:0:644:regular file:1' ]] || fail
mapfile -t seal < "$config/cutover-approved"
[[ ${#seal[@]} == 2 && ${seal[0]} =~ ^[a-f0-9]{64}$ && ${seal[1]} =~ ^[a-f0-9]{64}$ ]] || fail
printf '%s  %s\n' "${seal[0]}" "$fragment" "${seal[1]}" "$config/backend.env" | sha256sum --check --status
# Keep Spring/JVM overrides out of the environment. The unit sets production safety flags.
for key in SPRING_DATASOURCE_USERNAME SPRING_DATASOURCE_PASSWORD APP_JWT_SECRET; do
  [[ $(grep -c "^$key=..*" "$config/backend.env") == 1 ]] || fail
done
secure_cookie="(true|'true'|\"true\")"
if grep -qEv "^(#.*|[[:space:]]*|APP_AUTH_COOKIE_SECURE=$secure_cookie|(SPRING_DATASOURCE_USERNAME|SPRING_DATASOURCE_PASSWORD|APP_JWT_SECRET)=[^[:cntrl:]]+)$" "$config/backend.env"; then fail; fi

show() { "$systemctl" show --value -p "$1" "$unit"; }
expect() { local actual; actual=$(show "$1") && [[ "$actual" == "$2" ]] || fail; }
expect Id "$unit"
expect LoadState loaded
expect FragmentPath "$fragment"
expect DropInPaths ''
expect NeedDaemonReload no
expect Type exec
expect User eke-production-backend
expect Group eke-production-backend
expect DynamicUser no
expect WorkingDirectory "$api"
expect KillMode control-group
expect StopWhenUnneeded no
expect NoNewPrivileges yes
expect ProtectSystem strict
expect ProtectHome yes
expect ReadWritePaths "$api/data $api/uploads"
expect EnvironmentFiles "$config/backend.env (ignore_errors=no)"
start=$(show ExecStart)
[[ "$start" == '{ path=/usr/bin/java ; argv[]=/usr/bin/java -Duser.dir='"$api"' -jar '"$api"'/current/app.jar --spring.config.location=classpath:/application.properties '* ]] || fail
for property in ExecCondition ExecStartPre ExecStartPost ExecStop ExecStopPost OnFailure OnSuccess \
  PartOf ConsistsOf BindsTo BoundBy PropagatesStopTo StopPropagatedFrom ConflictedBy RequiredBy \
  Requisite RequisiteOf Upholds UpheldBy Triggers TriggeredBy; do
  expect "$property" ''
done
expect Conflicts shutdown.target
wants=$(show Wants)
[[ -z "$wants" || "$wants" == -.mount ]] || fail
requires=$(show Requires)
for dependency in $requires; do
  case "$dependency" in sysinit.target|system.slice|-.mount) ;; *) fail;; esac
done

runtime_uid=$(id -u eke-production-backend)
runtime_gid=$(id -g eke-production-backend)
[[ "$runtime_uid" != 0 && "$runtime_gid" != 0 ]]
for directory in "$api" "$api/data" "$api/uploads"; do
  [[ "$(realpath -e -- "$directory")" == "$directory" && -d "$directory" ]] || fail
done
# The deploy user can switch its pointer, while the sticky parent protects data entries.
[[ "$(stat -c '%u:%a' -- "$api")" =~ ^0:[1357][0-7]{3}$ ]] || fail
for directory in "$api/data" "$api/uploads"; do
  [[ "$(stat -c '%u:%g:%a' -- "$directory")" == "$runtime_uid:$runtime_gid:700" ]] || fail
done
database="$api/data/mydb.mv.db"
[[ "$(stat -c '%u:%g:%a:%F:%h' -- "$database")" == "$runtime_uid:$runtime_gid:600:regular file:1" && -s "$database" ]] || fail

verify_process() {
  local pid=$1
  local -a argv
  [[ "$pid" =~ ^[1-9][0-9]*$ && "$(readlink -f -- "$proc/$pid/cwd")" == "$api" &&
     "$(readlink -f -- "$proc/$pid/exe")" == "$(readlink -f -- /usr/bin/java)" ]] || fail
  grep -Eq "^Uid:[[:space:]]+$runtime_uid[[:space:]]+$runtime_uid[[:space:]]+$runtime_uid[[:space:]]+$runtime_uid$" "$proc/$pid/status"
  grep -Eq "^Gid:[[:space:]]+$runtime_gid[[:space:]]+$runtime_gid[[:space:]]+$runtime_gid[[:space:]]+$runtime_gid$" "$proc/$pid/status"
  mapfile -d '' -t argv < "$proc/$pid/cmdline"
  [[ ${argv[0]} == /usr/bin/java && ${argv[1]} == "-Duser.dir=$api" &&
     ${argv[2]} == -jar && ${argv[3]} == "$api/current/app.jar" ]] || fail
}

case "$action" in
  running)
    "$systemctl" is-active --quiet "$unit"
    pid=$(show MainPID)
    verify_process "$pid"
    ss -H -ltnp 'sport = :18082' | awk -v pid="$pid" '
      $4 ~ /^(127[.]0[.]0[.]1|\[::ffff:127[.]0[.]0[.]1\]):18082$/ && index($0, "pid=" pid ",") { owned++ }
      END { exit !(NR == 1 && owned == 1) }'
    ;;
  idle)
    expect MainPID 0
    case "$(show ActiveState)" in
      inactive) ;;
      failed)
        # A controlled systemctl stop can make the JVM exit with 128 + SIGTERM.
        expect Result exit-code
        expect ExecMainCode 1
        expect ExecMainStatus 143
        ;;
      *) fail ;;
    esac
    listeners=$(ss -H -ltn '( sport = :8080 or sport = :18082 )')
    [[ -z "$listeners" ]] || fail
    ;;
  restart|stop)
    pid=$(show MainPID)
    if [[ "$pid" != 0 ]]; then verify_process "$pid"; fi
    if [[ "$action" == restart ]]; then
      target=$(readlink -- "$api/current")
      [[ "$target" =~ ^$api/releases/[a-f0-9]{40}-[0-9]+-[0-9]+$ &&
         "$(realpath -e -- "$target/app.jar")" == "$target/app.jar" &&
         -f "$target/app.jar" && -s "$target/app.jar" ]] || fail
    fi
    exec "$systemctl" "$action" "$unit"
    ;;
esac
