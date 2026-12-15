# Administrator access

## Local sign-in on Windows

From the repository root in PowerShell, run `.\deploy\start-local-admin.ps1`. This uses the built JAR, exported frontend and existing local H2 database. It binds to loopback only, starts with schema validation and uses a fresh signing key per run. Press Ctrl+C in that terminal to stop both processes.

If a local encrypted handoff was provisioned, open a second private PowerShell window under the same Windows account and run `.\deploy\start-local-admin.ps1 -RevealOnce`. This displays the temporary password once and removes the DPAPI delivery file. Save it in a password manager before closing the terminal. Avoid transcripts and screen sharing. The temporary password remains valid until changed or reset.

Open [local sign-in](http://127.0.0.1:3100/login/). Use the exact account identifier in Username. After signing in, enter the temporary password again and choose a new password. Sign in again. A Super Admin can now open **Administrators**. Use **Edit** for username, role and status. Use **Reset password** to issue a temporary password privately. A reset revokes all existing sessions.

## Findings and access policy

- The previous startup initializer read environment credentials when no ADMIN existed. No literal default seed was found in the current source. The initializer and its configuration have been removed. Startup never creates accounts. The known default login is rejected, and a matching legacy row is disabled after a different Super Admin authenticates with a permanent password or finishes rotation.
- The previous role enum did not recognize the historical SUPERADMIN spelling. The migration preserves historical privileges. Review the existing roster after signing in. No user records are deleted.
- Registration previously allowed regular administrators to create accounts and replaced the caller's cookie. The old route is denied. Only SUPER_ADMIN can list, create, edit, enable, disable, promote or reset administrative accounts. USER records are excluded. Both ADMIN and SUPER_ADMIN can manage content.
- Administrative changes lock the roster in ID order and recheck the acting account. A Super Admin can use **Delete** to permanently remove another administrator and revoke their sessions. Self-deletion and changes to your own role, status or login are blocked, which keeps at least one confirmed Super Admin active. Use **Change password** for your own account.
- BCrypt remains the password encoder. New passwords require at least 15 characters and a maximum of 72 UTF-8 bytes. New accounts and resets have only password-change access until rotation. Password changes verify the current password.
- Signed JWT sessions expire after four hours. Each protected request validates the account ID, enabled status and version. Changes to an account and logout invalidate all its sessions, including bearer tokens. Old unversioned tokens require a fresh sign-in. Browser login with an Origin header uses an HttpOnly, SameSite Strict cookie. Use Secure cookies on HTTPS.
- The exported admin shell contains no private records. It checks GET /api/auth/me before loading content. Spring enforces permissions independently. Protected reads return 401 for missing or invalid sessions and 403 for insufficient privileges. CSRF failures also return 403.
- Login and cookie-authenticated writes require the cookie and X-XSRF-TOKEN header obtained from GET /api/auth/csrf. Non-browser clients without an Origin header still receive the token in the login response. Use the same-origin proxy for the UI.

## Offline provisioning for an authorized environment

1. Stop the application and back up H2 before migration. Confirm the database path and account roster. Use the matching H2 version. For a database already at 004 apply [005-admin-access.sql](../deploy/staging/migrations/005-admin-access.sql) offline. Older databases also need the missing numbered migrations in order. The migration adds active, temporary_password and version and converts legacy role names. H2 DDL commits independently. Restore the backup with the previous build if migration fails.
2. Load the target service's protected environment, including APP_JWT_SECRET, SPRING_DATASOURCE_URL with IFEXISTS=TRUE, database credentials and SPRING_JPA_HIBERNATE_DDL_AUTO=validate. Never use create on an existing database. Remove obsolete bootstrap variables. Do not place passwords on the command line.
3. From Backend/ece-website with the packaged JAR, run the command below in an interactive terminal. Replace the example identifier. For a new user, generate a unique random temporary password in a password manager and enter it at the hidden prompt. For an existing user, enter their current password. The command verifies it before granting privileges and refuses ambiguous or inactive identities. It exits without starting a web server. Repeating it with the current password preserves the account. The application logs account IDs and role actions without credentials.

```sh
java -jar target/ece-website-0.0.1-SNAPSHOT.jar bootstrap-admin owner@example.org
```

4. Activate the matching backend and frontend together only with deployment authorization. The staging proxy allowlist is in [eke-staging-api-routes.conf](../deploy/staging/eke-staging-api-routes.conf). Forward the password and administrator routes, preserve cookies and CSRF headers, and disable caching. Confirm a working Super Admin before retiring any additional legacy account manually.

## Implementation inventory

| Area | Files |
| --- | --- |
| Spring entry point and security | EceWebsiteApplication.java, config/ApplicationConfig.java, config/JwtAuthFilter.java, config/SecurityConfig.java, main and test application.properties |
| Identity and authorization | entity/Admin.java, entity/Role.java, repository/AdminRepository.java, service/AdminService.java, service/AuthService.java, service/JwtService.java |
| API | controller/AuthController.java, dto/AuthenticationRequest.java, dto/AuthenticationResponse.java |
| Removed | config/DataInitializer.java, duplicate service/AdminDetailsService.java |
| Frontend | src/lib/admin-api.ts, src/app/admin/AdminDashboard.tsx, AdminUsers.tsx, admin.module.css |
| Tests | AdminAccessTests.java, scripts/admin-qa.mjs, full-stack-qa.mjs, news-integration-qa.mjs |
| Operations | deploy/backend.env.example, deploy/start-local-admin.ps1, staging proxy and migration linked above, docs/LOCAL_FULL_STACK_SETUP.md, this guide |

## Verification

Run Maven verify in Backend/ece-website. In Frontend/ece-website run npm run typecheck, npm run build, npm test, node scripts/full-stack-qa.mjs and node scripts/news-integration-qa.mjs. The integration scripts generate disposable credentials and data and exercise real first-login rotation. The separate projects-live test requires its own disposable backend with a rotated account. Never point tests at shared data.
