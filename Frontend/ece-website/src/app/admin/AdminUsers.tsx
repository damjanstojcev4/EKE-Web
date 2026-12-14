"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiError, apiRequest, type AdminIdentity } from "@/lib/admin-api";
import s from "./admin.module.css";

type Account = AdminIdentity & { active: boolean };
type Props = { onError: (cause: unknown) => void };
const endpoint = "/auth/admins";

function send<T>(path: string, data: unknown, method = "POST") {
  return apiRequest<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

function useSubmission(onError: Props["onError"]) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      if (cause instanceof ApiError && [401, 403].includes(cause.status))
        onError(cause);
      else setError(cause instanceof Error ? cause.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

function NewPassword({ temporary = false }) {
  return (
    <label className={s.full}>
      {temporary ? "Temporary password" : "New password"}
      <input
        type="password"
        name="password"
        required
        minLength={15}
        autoComplete="new-password"
      />
      <span className={s.fieldHint}>
        Use 15 or more characters, up to 72 UTF-8 bytes.{" "}
        {temporary &&
          "Share privately. The recipient must change it at first sign-in."}
      </span>
    </label>
  );
}

export function PasswordChange({ onError }: Props) {
  const { busy, error, run } = useSubmission(onError);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(async () => {
      if (form.get("password") !== form.get("confirm"))
        throw new Error("Passwords must match.");
      await send("/auth/password", {
        currentPassword: form.get("currentPassword"),
        password: form.get("password"),
      });
      window.location.replace("/login/");
    });
  }
  return (
    <section>
      <div className={s.pageHeading}>
        <div>
          <h1>Change password</h1>
          <p>
            Enter your current or temporary password. Sign in again with your
            new password to continue.
          </p>
        </div>
      </div>
      <form className={s.editor} onSubmit={submit}>
        <fieldset disabled={busy} className={s.formGrid}>
          <label className={s.full}>
            Current password
            <input
              type="password"
              name="currentPassword"
              required
              autoComplete="current-password"
            />
          </label>
          <NewPassword />
          <label className={s.full}>
            Confirm new password
            <input
              type="password"
              name="confirm"
              required
              autoComplete="new-password"
            />
          </label>
        </fieldset>
        {error && (
          <p role="alert" className={s.error}>
            {error}
          </p>
        )}
        <div className={s.formFooter}>
          <button disabled={busy} className={s.primary}>
            Save password
          </button>
        </div>
      </form>
    </section>
  );
}

export function AdminUsers({
  actor,
  onError,
}: Props & { actor: AdminIdentity }) {
  const [users, setUsers] = useState<Account[]>();
  const [editing, setEditing] = useState<{
    mode: "create" | "edit" | "reset";
    user?: Account;
  }>();
  const [notice, setNotice] = useState("");
  const { busy, error, run, setError } = useSubmission(onError);
  useEffect(() => {
    let live = true;
    apiRequest<Account[]>(endpoint)
      .then((data) => {
        if (live) setUsers(data);
      })
      .catch((cause) => {
        if (!live) return;
        if (cause instanceof ApiError && [401, 403].includes(cause.status))
          onError(cause);
        else setError("Unable to load administrators. Refresh to retry.");
      });
    return () => {
      live = false;
    };
  }, [onError, setError]);

  const target = editing?.user;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const details = {
      username: String(form.get("username")).trim(),
      role: form.get("role"),
      active: form.get("active") === "true",
    };
    const password = form.get("password");
    void run(async () => {
      const saved = !target
        ? await send<Account>(endpoint, { details, password })
        : editing?.mode === "reset"
          ? await send<Account>(endpoint + "/" + target.id + "/password", {
              password,
            })
          : await send<Account>(endpoint + "/" + target.id, details, "PUT");
      setUsers((current) => [
        ...(current || []).filter((u) => u.id !== saved.id),
        saved,
      ]);
      setEditing(undefined);
      setNotice("Saved changes for " + saved.username + ".");
    });
  }

  return (
    <section>
      <div className={s.pageHeading}>
        <div>
          <div className={s.eyebrow}>ACCESS CONTROL</div>
          <h1>Administrators</h1>
          <p>
            Only Super Admins can manage accounts. Changes end the affected
            user’s sessions.
          </p>
        </div>
        {!editing && (
          <button
            disabled={!users}
            className={s.primary}
            onClick={() => {
              setNotice("");
              setEditing({ mode: "create" });
            }}
          >
            Add administrator
          </button>
        )}
      </div>
      {notice && (
        <p className={s.notice} role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      {editing ? (
        <form className={s.editor} onSubmit={submit}>
          <div className={s.formHeader}>
            <h2>
              {editing.mode === "reset"
                ? "Reset password for " + target?.username
                : target
                  ? "Edit administrator"
                  : "Add administrator"}
            </h2>
          </div>
          <fieldset disabled={busy} className={s.formGrid}>
            {editing.mode !== "reset" && (
              <>
                <label className={s.full}>
                  Username or email
                  <input
                    name="username"
                    required
                    maxLength={100}
                    defaultValue={target?.username}
                    autoComplete="off"
                  />
                </label>
                <label>
                  Role
                  <select name="role" defaultValue={target?.role}>
                    <option value="ADMIN">Administrator</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </select>
                </label>
                <label>
                  Status
                  <select
                    name="active"
                    defaultValue={String(target?.active ?? true)}
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>
              </>
            )}
            {editing.mode !== "edit" && <NewPassword temporary />}
          </fieldset>
          <div className={s.formFooter}>
            <button className={s.primary} disabled={busy}>
              Save changes
            </button>
            <button
              type="button"
              disabled={busy}
              className={s.secondary}
              onClick={() => {
                setEditing(undefined);
                setError("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className={s.content}>
          {!users && !error && (
            <p className={s.row} role="status">
              Loading administrators…
            </p>
          )}
          {users?.map((user) => (
            <div className={s.row + " " + s.accountRow} key={user.id}>
              <strong>
                {user.username}
                {user.id === actor.id && " (you)"}
              </strong>
              <span>
                {user.role === "SUPER_ADMIN" ? "Super Admin" : "Administrator"}
              </span>
              <span className={user.active ? s.ongoingBadge : s.pastBadge}>
                {user.active ? "Active" : "Inactive"}
              </span>
              {user.temporaryPassword && (
                <span className={s.storyBadge}>Password change required</span>
              )}
              {actor.id !== user.id && (
                <div className={s.rowActions}>
                  <button
                    onClick={() => {
                      setNotice("");
                      setEditing({ mode: "edit", user });
                    }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setNotice("");
                      setEditing({ mode: "reset", user });
                    }}
                  >
                    Reset password
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
