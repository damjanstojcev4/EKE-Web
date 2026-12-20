#!/bin/bash
# Root-owned helper. Run only under the production deployment lock.
set -euo pipefail
export PATH=/usr/sbin:/usr/bin:/sbin:/bin LC_ALL=C
unset CDPATH
umask 077
runtime=eke-production-backend
deployer=eke-production
api=/srv/eke-production-backend
unit=eke-production-backend.service
guard=/usr/local/sbin/eke-production-backend-control
backup_root=/var/backups/eke-production-releases
rehearsal_root=/srv/eke-production-rehearsal

digest() { sha256sum < "$1" | cut -d' ' -f1; }
fail() { echo "$*" >&2; exit 1; }

if [[ "${1:-}" == smoke ]]; then
  [[ $# == 1 && "$(id -un)" == "$runtime" && "$PWD" =~ ^/srv/eke-production-rehearsal/[a-f0-9]{40}-[0-9]+-[0-9]+/work$ ]]
  /usr/bin/java -Xmx256m -Duser.dir="$PWD" -jar ../app.jar \
    --spring.config.location=classpath:/application.properties \
    --server.address=127.0.0.1 --server.port=18082 \
    "--spring.datasource.url=jdbc:h2:file:$PWD/data/mydb;IFEXISTS=TRUE;FILE_LOCK=FS" \
    --spring.jpa.hibernate.ddl-auto=validate --spring.sql.init.mode=never \
    --spring.flyway.enabled=false --spring.liquibase.enabled=false \
    --spring.h2.console.enabled=false --app.security.cookie-secure=true &
  candidate=$!
  trap 'kill "$candidate" 2>/dev/null || true; wait "$candidate" 2>/dev/null || true' EXIT
  for ((attempt=0; attempt<90; attempt++)); do
    kill -0 "$candidate" || exit 1
    if curl -fsS --max-time 2 http://127.0.0.1:18082/api/projects/ >/dev/null 2>&1 &&
       curl -fsS --max-time 2 http://127.0.0.1:18082/api/news/homepage >/dev/null 2>&1; then
      exit 0
    fi
    sleep 1
  done
  fail 'Candidate did not pass isolated production schema and API checks.'
fi

[[ "$(id -u)" == 0 && "$(stat -c '%u:%g:%a:%F' "$backup_root")" == '0:0:700:directory' ]]
case "${1:-}" in
  verify-backup)
    [[ $# == 1 ]]
    latest=$(readlink -- "$backup_root/latest")
    [[ "$latest" =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]]
    [[ "$(realpath -e -- "$backup_root/$latest")" == "$backup_root/$latest" ]]
    [[ -n "$(find "$backup_root/$latest/SHA256SUMS" -maxdepth 0 -type f -mmin -1440 -print)" ]] ||
      fail 'No complete production release backup from the last 24 hours.'
    (cd "$backup_root/$latest" && sha256sum --check --status SHA256SUMS)
    echo "Backup: verified recent production snapshot $latest"
    exit 0
    ;;
  rehearse)
    [[ $# == 3 && "$2" =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ && "$3" =~ ^[a-f0-9]{64}$ ]]
    ;;
  *) exit 1 ;;
esac

release=$2
candidate_hash=$3
candidate_path="$api/releases/$release/app.jar"
snapshot="$backup_root/$release"
rehearsal="$rehearsal_root/$release"
"$guard" running
[[ "$(realpath -e -- "$candidate_path")" == "$candidate_path" ]]
[[ "$(stat -c '%u:%G:%a:%F' "$rehearsal_root")" == "0:$runtime:710:directory" ]]
mkdir -m 0700 -- "$snapshot"
# Read the submitted JAR with deployment-user access, and run only its checked copy.
runuser -u "$deployer" -- cat -- "$candidate_path" > "$snapshot/app.jar"
[[ "$(digest "$snapshot/app.jar")" == "$candidate_hash" ]]
database_size=$(stat -c %s "$api/data/mydb.mv.db")
uploads_size=$(du -sb -- "$api/uploads" | cut -f1)
available=$(df -PB1 -- "$backup_root" | awk 'NR == 2 {print $4}')
rehearsal_space=$(df -PB1 -- "$rehearsal_root" | awk 'NR == 2 {print $4}')
(( available > 3 * database_size + uploads_size + 134217728 &&
   rehearsal_space > 2 * database_size + 134217728 )) || fail 'Insufficient space for production backup and rehearsal.'

# Restore the incumbent service after the brief snapshot window even if copying fails.
resume() {
  status=$?
  trap - EXIT HUP INT TERM
  if ! "$guard" running >/dev/null 2>&1; then
    "$guard" restart || {
      echo 'Backup: incumbent restart failed; operator action required' >&2
      exit 1
    }
  fi
  exit "$status"
}
trap resume EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
"$guard" stop
"$guard" idle
cp --reflink=auto -- "$api/data/mydb.mv.db" "$snapshot/mydb.mv.db"
cmp --silent -- "$api/data/mydb.mv.db" "$snapshot/mydb.mv.db"
tar -C "$api" -cf "$snapshot/uploads.tar" uploads
"$guard" restart
trap - EXIT HUP INT TERM

mkdir -m 0710 -- "$rehearsal"
trap 'rm -rf -- "$rehearsal"' EXIT
chgrp "$runtime" "$rehearsal"
mkdir -p -- "$rehearsal/work/data" "$rehearsal/work/uploads"
install -g "$runtime" -m 0640 "$snapshot/app.jar" "$rehearsal/app.jar"
cp -- "$snapshot/mydb.mv.db" "$rehearsal/work/data/mydb.mv.db"
chown -R "$runtime:$runtime" "$rehearsal/work"
chmod 0700 "$rehearsal/work"
# Use the normal production Java and credential source on a disposable copy,
# with a private network and no access to either environment's live storage.
systemd-run --quiet --wait --pipe --collect --unit="eke-production-check-$release" \
  --property="User=$runtime" --property="Group=$runtime" \
  --property="WorkingDirectory=$rehearsal/work" \
  --property=EnvironmentFile=/etc/eke-production/backend.env \
  --property=PrivateNetwork=yes --property=PrivateTmp=yes \
  --property=NoNewPrivileges=yes --property=ProtectSystem=strict --property=ProtectHome=yes \
  --property=MemoryMax=512M --property=CPUQuota=75% \
  --property="InaccessiblePaths=$api /srv/eke-staging-backend" \
  --property="ReadWritePaths=$rehearsal/work" --property=RuntimeMaxSec=120 \
  /usr/local/sbin/eke-production-prepare-backend smoke > "$snapshot/rehearsal.log" 2>&1 ||
  fail 'Production candidate failed compatibility rehearsal. The active release was retained.'

(
  cd "$snapshot"
  sha256sum mydb.mv.db uploads.tar > SHA256SUMS
  sha256sum --check --status SHA256SUMS
)
ln -s -- "$release" "$backup_root/.latest-$release"
mv -Tf -- "$backup_root/.latest-$release" "$backup_root/latest"
echo "Backup: verified closed production snapshot $release"
echo 'Migrations: existing schema verified on an isolated production copy'
