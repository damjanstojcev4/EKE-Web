#!/usr/bin/env bash
# Exercise the installed sudo entry point with fake systemd and process metadata.
set -euo pipefail
root=$(cd -- "$(dirname -- "$0")/../.." && pwd)
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
export API="$scratch/backend" CONFIG="$scratch/etc" FRAGMENT="$scratch/production.service"
export PROC="$scratch/proc" JAVA="$scratch/java" LOG="$scratch/log" CASE=ok
export REAL_STAT
REAL_STAT=$(command -v stat)
export PATH="$scratch/bin:$PATH"
mkdir -p "$scratch/bin" "$CONFIG" "$PROC/42" "$API/data" "$API/uploads"
target="$API/releases/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-1-1"
mkdir -p "$target"
ln -s "$target" "$API/current"
ln -s "$API" "$PROC/42/cwd"
ln -s "$JAVA" "$PROC/42/exe"
printf fixture > "$JAVA"
printf fixture > "$target/app.jar"
printf persistent > "$API/data/mydb.mv.db"
cp "$root/deploy/production/eke-production-backend.service.example" "$FRAGMENT"
printf 'SPRING_DATASOURCE_USERNAME=test\nSPRING_DATASOURCE_PASSWORD=test\nAPP_JWT_SECRET=fixture\nAPP_AUTH_COOKIE_SECURE="true"\n' > "$CONFIG/backend.env"
printf 'Uid:\t1500\t1500\t1500\t1500\nGid:\t1500\t1500\t1500\t1500\n' > "$PROC/42/status"
printf '%s\0' "$JAVA" "-Duser.dir=$API" -jar "$API/current/app.jar" > "$PROC/42/cmdline"
seal() { sha256sum "$FRAGMENT" "$CONFIG/backend.env" | cut -d ' ' -f 1 > "$CONFIG/cutover-approved"; }
seal
sed -e '/^export PATH=/d' -e 's|^api=.*|api="$API"|' -e 's|^config=.*|config="$CONFIG"|' \
    -e 's|^fragment=.*|fragment="$FRAGMENT"|' -e 's|^systemctl=.*|systemctl=systemctl|' \
    -e 's|^proc=.*|proc="$PROC"|' -e 's|/usr/bin/java|'"$JAVA"'|g' \
    "$root/deploy/production/guard-backend.sh" > "$scratch/guard.sh"

cat > "$scratch/bin/stat" <<'MOCK'
#!/usr/bin/env bash
file=${*: -1}
[[ -e "$file" ]] || exit 1
case "$file" in
  "$CONFIG") echo 0:0:700:directory;;
  "$CONFIG/cutover-approved"|"$CONFIG/backend.env") echo '0:0:600:regular file:1';;
  "$FRAGMENT") echo '0:0:644:regular file:1';;
  "$API") if [[ "$CASE" == nonsticky ]]; then echo '0:770'; else echo '0:1770'; fi;;
  "$API/data"|"$API/uploads") echo '1500:1500:700';;
  "$API/data/mydb.mv.db") echo '1500:1500:600:regular file:1';;
  *) exec "$REAL_STAT" "$@";;
esac
MOCK
cat > "$scratch/bin/id" <<'MOCK'
#!/usr/bin/env bash
[[ "$*" == '-u eke-production-backend' || "$*" == '-g eke-production-backend' ]] || exit 99
echo 1500
MOCK
cat > "$scratch/bin/ss" <<'MOCK'
#!/usr/bin/env bash
if [[ "$CASE" == listener ]]; then
  echo 'legacy listener'
elif [[ "$*" == '-H -ltnp sport = :18082' ]]; then
  pid=42
  if [[ "$CASE" == wrong-listener ]]; then pid=5; fi
  printf 'LISTEN 0 100 [::ffff:127.0.0.1]:18082 *:* users:(("java",pid=%s,fd=10))\n' "$pid"
fi
MOCK
cat > "$scratch/bin/systemctl" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ ${*: -1} == eke-production-backend.service ]] || exit 99
case "$1" in
  restart|stop) printf '%s\n' "$*" >> "$LOG"; exit;;
  is-active) exit 0;;
  show) [[ "$2" == --value && "$3" == -p ]];;
  *) exit 99;;
esac
case "$4" in
  Id) echo eke-production-backend.service;;
  LoadState) echo loaded;;
  FragmentPath) echo "$FRAGMENT";;
  DropInPaths) if [[ "$CASE" == override ]]; then echo override.conf; fi;;
  NeedDaemonReload) if [[ "$CASE" == pending-reload ]]; then echo yes; else echo no; fi;;
  Type) echo exec;;
  User) if [[ "$CASE" == root ]]; then echo root; else echo eke-production-backend; fi;;
  Group) if [[ "$CASE" == group ]]; then echo eke-staging-backend; else echo eke-production-backend; fi;;
  WorkingDirectory) if [[ "$CASE" == legacy ]]; then echo /root/eke; else echo "$API"; fi;;
  DynamicUser|StopWhenUnneeded) echo no;;
  KillMode) echo control-group;;
  NoNewPrivileges|ProtectHome) echo yes;;
  ProtectSystem) echo strict;;
  ReadWritePaths)
    if [[ "$CASE" == unsafe-write-path ]]; then echo /srv/eke-staging-backend/data; else echo "$API/data $API/uploads"; fi;;
  EnvironmentFiles) printf '%s (ignore_errors=no)\n' "$CONFIG/backend.env";;
  ExecStart) printf '{ path=%s ; argv[]=%s -Duser.dir=%s -jar %s/current/app.jar --spring.config.location=classpath:/application.properties --more ; }\n' "$JAVA" "$JAVA" "$API" "$API";;
  ExecStop) if [[ "$CASE" == hook ]]; then echo unexpected-hook; fi;;
  RequiredBy) if [[ "$CASE" == dependency ]]; then echo eke-staging-backend.service; fi;;
  Conflicts) echo shutdown.target;;
  Requires) echo 'system.slice sysinit.target -.mount';;
  Wants) if [[ "$CASE" == extra-wants ]]; then echo eke-staging-backend.service; else printf '%s\n' '-.mount'; fi;;
  ActiveState)
    case "$CASE" in
      idle-exit-143|idle-exit-crash|idle-signal-143) echo failed;;
      *) echo inactive;;
    esac;;
  MainPID) case "$CASE" in idle|idle-*|listener) echo 0;; *) echo 42;; esac;;
  Result) echo exit-code;;
  ExecMainCode) if [[ "$CASE" == idle-signal-143 ]]; then echo 2; else echo 1; fi;;
  ExecMainStatus) if [[ "$CASE" == idle-exit-crash ]]; then echo 1; else echo 143; fi;;
  *) ;;
esac
MOCK
chmod +x "$scratch/bin/"*
: > "$LOG"
guard() { bash "$scratch/guard.sh" "$@"; }
reject() { if guard "$@"; then exit 1; fi; }
for failure in legacy root group hook dependency override pending-reload nonsticky unsafe-write-path extra-wants; do CASE="$failure" reject restart; done
CASE=listener reject idle
CASE=idle guard idle
CASE=idle-exit-143 guard idle
CASE=idle-exit-crash reject idle
CASE=idle-signal-143 reject idle
guard running
CASE=wrong-listener reject running
printf 'Uid:\t0\t0\t0\t0\n' > "$PROC/42/status"
reject running
reject restart
printf 'Uid:\t1500\t1500\t1500\t1500\nGid:\t1500\t1500\t1500\t1500\n' > "$PROC/42/status"
printf '\n' >> "$CONFIG/backend.env"
reject restart
printf 'SPRING_JPA_HIBERNATE_DDL_AUTO=update\n' >> "$CONFIG/backend.env"
seal
reject restart
sed -i '/SPRING_JPA_HIBERNATE_DDL_AUTO/d' "$CONFIG/backend.env"
sed -i 's/APP_AUTH_COOKIE_SECURE="true"/APP_AUTH_COOKIE_SECURE=false/' "$CONFIG/backend.env"
seal
reject restart
sed -i 's/APP_AUTH_COOKIE_SECURE=false/APP_AUTH_COOKIE_SECURE="true"/' "$CONFIG/backend.env"
seal
unlink "$CONFIG/cutover-approved"
reject restart
seal
reject restart eke-staging-backend.service
test ! -s "$LOG"
guard restart
guard stop
[[ $(cat "$LOG") == $'restart eke-production-backend.service\nstop eke-production-backend.service' ]]
[[ $(cat "$API/data/mydb.mv.db") == persistent ]]
echo 'Root guard checks cutover authorization, identity, dependencies, runtime and exact service actions.'
