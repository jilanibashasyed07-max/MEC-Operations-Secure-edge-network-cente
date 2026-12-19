import { useEffect, useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";

type Account = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export default function AccountSecuritySettings() {
  const [account, setAccount] = useState<Account | null>(null);
  const [name, setName] = useState("");
  const [passwordMinimum, setPasswordMinimum] = useState(8);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/api/auth/me"), api.get("/api/auth/policy")])
      .then(([accountResponse, policyResponse]) => {
        if (!active) return;
        const nextAccount = accountResponse.data as Account;
        setAccount(nextAccount);
        setName(nextAccount.name);
        setPasswordMinimum(policyResponse.data.password_min_length);
      })
      .catch((reason) => {
        if (active) setError(apiErrorMessage(reason, "Could not load account settings."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSavingProfile(true);
    try {
      const { data } = await api.put("/api/auth/profile", { name: name.trim() });
      setAccount(data);
      localStorage.setItem("mec_user", JSON.stringify(data));
      window.dispatchEvent(new CustomEvent("mec-user-updated", { detail: data }));
      setMessage("Profile updated.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Profile update failed."));
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (newPassword.length < passwordMinimum) {
      setError(`New password must contain at least ${passwordMinimum} characters.`);
      return;
    }
    setSavingPassword(true);
    try {
      await api.put("/api/auth/password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password updated.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Password update failed."));
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) return <div className="card settings-card" role="status">Loading account settings…</div>;

  return (
    <>
      {error && <div className="alert error" role="alert">{error}</div>}
      {message && <div className="alert success" role="status">{message}</div>}
      {account && (
        <section className="card profile">
          <div className="avatar">{name?.[0] || "U"}</div>
          <div>
            <h2>{name || "Operator"}</h2>
            <p>{account.email}</p>
            <span className="badge blue">{account.role.toUpperCase()}</span>
          </div>
        </section>
      )}
      <div className="chart-grid chart-grid-2">
        <form className="card form-grid settings-card" onSubmit={saveProfile}>
          <h2>Profile management</h2>
          <label>
            Display name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={100}
              required
            />
          </label>
          <label>
            Email address
            <input value={account?.email || ""} readOnly aria-describedby="email-readonly-note" />
            <small id="email-readonly-note">Email changes are not currently supported.</small>
          </label>
          <div className="form-actions">
            <button className="primary" type="submit" disabled={savingProfile}>
              {savingProfile ? "Saving…" : "Save profile"}
            </button>
          </div>
        </form>

        <form className="card form-grid settings-card" onSubmit={changePassword}>
          <h2>Change password</h2>
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </label>
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              minLength={passwordMinimum}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
            <small>Use at least {passwordMinimum} characters.</small>
          </label>
          <div className="form-actions">
            <button className="primary" type="submit" disabled={savingPassword}>
              {savingPassword ? "Updating…" : "Change password"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
