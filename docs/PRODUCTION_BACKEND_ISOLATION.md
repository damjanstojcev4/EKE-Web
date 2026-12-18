# Production backend deployment

This records the legacy deployment on `main` at `4d494bf2`. The original helper and fixtures are available at that revision. The current tree has an inert retirement entry point. Keep **Build Backend** disabled after retirement and use the managed procedure. [Final CI/CD handoff](FINAL_CICD_HANDOFF.md)

Production runs under `eke-production-backend.service` on Java 21, with
`WorkingDirectory=/root/eke`, JAR `/root/eke/app.jar`, and port 8080. GitHub's
**Build Backend** workflow builds on pull requests. Deployment requires a manual
run from `main`. The SSH helper replaces only the production JAR, restarts the
dedicated unit, and waits for HTTP 200 from the local API. If the restart or API
check fails, it restores `app.jar.previous` and retries the same unit once.

## Inspect the legacy service

From a trusted VPS console, inspect the effective production unit (including
drop-ins), current Java command, listener, local API and recent backups.
   Review the start commands and dependency chain for actions affecting other
   units. Confirm the PID runs Java 21 with `-jar /root/eke/app.jar` (or a relative
   `app.jar` from `/root/eke`) and owns the port 8080 listener. The deploy login
   needs access to that directory and permission to restart the exact unit.
   Run the following read-only checks with sufficient privileges.

   ```bash
   unit=eke-production-backend.service
   systemctl is-enabled "$unit"
   systemctl is-active "$unit"
   systemctl cat "$unit"
   systemctl show "$unit" -p NeedDaemonReload -p WorkingDirectory -p KillMode \
     -p ExecStop -p ExecStopPost -p ConsistsOf -p BoundBy -p PropagatesStopTo \
     -p Conflicts -p ConflictedBy -p OnFailure -p OnSuccess
   pid=$(systemctl show -p MainPID --value "$unit")
   ps -p "$pid" -o args=
   readlink -f "/proc/$pid/cwd"
   "/proc/$pid/exe" -version
   ss -ltnp 'sport = :8080'
   test -f /root/eke/app.jar && test -s /root/eke/app.jar && test ! -L /root/eke/app.jar
   status=$(curl -q --noproxy '*' -sS --max-time 3 -o /dev/null -w '%{http_code}' \
     http://127.0.0.1:8080/api/projects/) && test "$status" = 200
   ```

   Expect `NeedDaemonReload=no`, `KillMode=control-group`, HTTP 200, and
   empty stop hooks and stop propagation fields. The default conflict with
   `shutdown.target` is allowed. Verify the public production API returns HTTP
   200 as well.
