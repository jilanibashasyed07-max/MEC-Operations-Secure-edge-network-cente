import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, ShieldCheck, SlidersHorizontal, UserRound, Users } from "lucide-react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import PreferenceSettings from "../components/PreferenceSettings";
import { EmptyState, PageHeader } from "../components/DesignSystem";

type Configuration = {
  registration_enabled: boolean;
  access_token_minutes: number;
  latency_warning_ms: number;
  packet_loss_warning_percent: number;
  password_min_length: number;
};

const initialConfiguration: Configuration = {
  registration_enabled: true,
  access_token_minutes: 480,
  latency_warning_ms: 50,
  packet_loss_warning_percent: 2,
  password_min_length: 8,
};

export default function AdminSettings() {
  const [configuration, setConfiguration] = useState(initialConfiguration);
  const [customSettings, setCustomSettings] = useState<any[]>([]);
  const [customKey, setCustomKey] = useState("");
  const [customValue, setCustomValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const [configResponse, settingsResponse] = await Promise.all([
      api.get("/api/admin/configuration"),
      api.get("/api/admin/settings"),
    ]);
    setConfiguration(configResponse.data);
    setCustomSettings(settingsResponse.data);
  }

  useEffect(() => {
    let active = true;
    load()
      .catch((reason) => {
        if (active) setError(apiErrorMessage(reason, "Could not load administrator settings."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function saveConfiguration(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      const { data } = await api.put("/api/admin/configuration", configuration);
      setConfiguration(data);
      setMessage("System, network, and security settings saved.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not save administrator settings."));
    } finally {
      setSaving(false);
    }
  }

  async function saveCustomSetting(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSavingCustom(true);
    try {
      await api.put("/api/admin/settings", { key: customKey.trim(), value: customValue });
      setCustomKey("");
      setCustomValue("");
      await load();
      setMessage("Custom setting saved.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not save the custom setting."));
    } finally {
      setSavingCustom(false);
    }
  }

  if (loading) {
    return <><PageHeader title="Administrator Settings" description="Role-protected operational configuration"/><div className="card settings-card" role="status">Loading settings...</div></>;
  }

  return (
    <>
      <PageHeader title="Administrator Settings" description="Role-protected account, system, network, and security configuration"/>
      {error && <div className="alert error" role="alert">{error}</div>}
      {message && <div className="alert success" role="status">{message}</div>}

      <div className="settings-shortcuts">
        <Link className="card settings-shortcut" to="/admin/profile">
          <UserRound size={19}/><span><strong>Profile and password</strong><small>Update your administrator account.</small></span>
        </Link>
        <Link className="card settings-shortcut" to="/admin/users">
          <Users size={19}/><span><strong>Accounts and roles</strong><small>Create admins/users and manage role assignments.</small></span>
        </Link>
      </div>

      <section className="settings-section">
        <div className="settings-section-heading">
          <SlidersHorizontal size={18}/><div><h2>System and network configuration</h2><p>These controls are validated and used by registration, authentication, and network telemetry.</p></div>
        </div>
        <form className="card form-grid settings-card" onSubmit={saveConfiguration}>
          <label className="settings-check">
            <input
              type="checkbox"
              checked={configuration.registration_enabled}
              onChange={(event) => setConfiguration({ ...configuration, registration_enabled: event.target.checked })}
            />
            <span><strong>Public registration</strong><small>Allow new user registrations from the sign-in page.</small></span>
          </label>
          <label>
            Access token lifetime (minutes)
            <input
              type="number"
              min="5"
              max="1440"
              required
              value={configuration.access_token_minutes}
              onChange={(event) => setConfiguration({ ...configuration, access_token_minutes: Number(event.target.value) })}
            />
          </label>
          <label>
            Latency warning threshold (ms)
            <input
              type="number"
              min="0.1"
              max="10000"
              step="0.1"
              required
              value={configuration.latency_warning_ms}
              onChange={(event) => setConfiguration({ ...configuration, latency_warning_ms: Number(event.target.value) })}
            />
          </label>
          <label>
            Packet-loss warning threshold (%)
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              required
              value={configuration.packet_loss_warning_percent}
              onChange={(event) => setConfiguration({ ...configuration, packet_loss_warning_percent: Number(event.target.value) })}
            />
          </label>
          <label>
            Minimum password length
            <input
              type="number"
              min="8"
              max="64"
              required
              value={configuration.password_min_length}
              onChange={(event) => setConfiguration({ ...configuration, password_min_length: Number(event.target.value) })}
            />
          </label>
          <div className="form-actions">
            <button className="primary" type="submit" disabled={saving}>{saving ? "Saving..." : "Save configuration"}</button>
          </div>
        </form>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <ShieldCheck size={18}/><div><h2>Role and permission policy</h2><p>Permissions are enforced by the API; this application uses fixed Admin and User roles.</p></div>
        </div>
        <div className="card role-policy">
          <div><strong>Admin</strong><span>Manage accounts, system configuration, edge nodes, and operational controls.</span></div>
          <div><strong>User</strong><span>Manage personal settings and access permitted task, report, and notification data.</span></div>
          <Link className="secondary" to="/admin/users">Manage accounts and roles</Link>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <KeyRound size={18}/><div><h2>Personal notification and appearance preferences</h2><p>These settings apply to the signed-in administrator only.</p></div>
        </div>
        <PreferenceSettings/>
      </section>

      <section className="settings-section">
        <h2>Additional stored settings</h2>
        <p>Custom key/value entries remain available for integrations that read them.</p>
        <form className="card form-inline" onSubmit={saveCustomSetting}>
          <label>Setting key<input value={customKey} onChange={(event) => setCustomKey(event.target.value)} maxLength={100} required/></label>
          <label>Setting value<input value={customValue} onChange={(event) => setCustomValue(event.target.value)} maxLength={2000} required/></label>
          <button className="secondary" type="submit" disabled={savingCustom}>{savingCustom ? "Saving..." : "Save custom setting"}</button>
        </form>
        {customSettings.length === 0 ? <EmptyState title="No custom settings" description="Saved custom settings will appear here."/> :
          <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>Key</th><th>Value</th></tr></thead><tbody>
            {customSettings.map((setting) => <tr key={setting.id}><td><strong>{setting.key}</strong></td><td>{setting.value}</td></tr>)}
          </tbody></table></div></div>}
      </section>
    </>
  );
}
