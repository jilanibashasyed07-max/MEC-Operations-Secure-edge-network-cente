import { useEffect, useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { applyUserPreferences, UserPreferences } from "../services/preferences";

const defaults: UserPreferences = {
  notifications_enabled: true,
  security_alerts: true,
  appearance: "pastel",
  compact_layout: false,
};

export default function PreferenceSettings() {
  const [preferences, setPreferences] = useState<UserPreferences>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/api/auth/preferences")
      .then(({ data }) => {
        if (!active) return;
        const next = { ...defaults, ...data } as UserPreferences;
        setPreferences(next);
        applyUserPreferences(next);
      })
      .catch((reason) => {
        if (active) setError(apiErrorMessage(reason, "Could not load preferences."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const { data } = await api.put("/api/auth/preferences", preferences);
      const next = { ...defaults, ...data } as UserPreferences;
      setPreferences(next);
      applyUserPreferences(next);
      setMessage("Preferences saved.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not save preferences."));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <section className="card settings-card" role="status">Loading preferences…</section>;

  return (
    <form className="card settings-card settings-preferences" onSubmit={save}>
      <div>
        <h2>Notifications and appearance</h2>
        <p>These preferences are saved to your account and apply across sessions.</p>
      </div>
      {error && <div className="alert error" role="alert">{error}</div>}
      {message && <div className="alert success" role="status">{message}</div>}
      <label className="settings-check">
        <input
          type="checkbox"
          checked={preferences.notifications_enabled}
          onChange={(event) => setPreferences({ ...preferences, notifications_enabled: event.target.checked })}
        />
        <span><strong>In-app notifications</strong><small>Show alerts in your Notifications page.</small></span>
      </label>
      <label className="settings-check">
        <input
          type="checkbox"
          checked={preferences.security_alerts}
          disabled={!preferences.notifications_enabled}
          onChange={(event) => setPreferences({ ...preferences, security_alerts: event.target.checked })}
        />
        <span><strong>Security alerts</strong><small>Include security events in the in-app notification feed.</small></span>
      </label>
      <label>
        Appearance
        <select
          value={preferences.appearance}
          onChange={(event) => setPreferences({
            ...preferences,
            appearance: event.target.value as UserPreferences["appearance"],
          })}
        >
          <option value="pastel">Pastel</option>
          <option value="high-contrast">Pastel high contrast</option>
        </select>
      </label>
      <label className="settings-check">
        <input
          type="checkbox"
          checked={preferences.compact_layout}
          onChange={(event) => setPreferences({ ...preferences, compact_layout: event.target.checked })}
        />
        <span><strong>Compact layout</strong><small>Reduce page padding and card spacing.</small></span>
      </label>
      <div className="form-actions">
        <button className="primary" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save preferences"}
        </button>
      </div>
    </form>
  );
}
