import { useEffect, useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { PageHeader, StatusBadge, EmptyState } from "../components/DesignSystem";
import { UserPlus } from "lucide-react";

type Account = {
  id: number;
  name: string;
  email: string;
  role: string;
  is_active: boolean;
};

export default function AdminUsers() {
  const [users, setUsers] = useState<Account[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "user" });
  const [minimumLength, setMinimumLength] = useState(8);
  const [currentUserId] = useState<number | undefined>(() => JSON.parse(localStorage.getItem("mec_user") || "{}").id);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const [usersResponse, policyResponse] = await Promise.all([
      api.get("/api/admin/users"),
      api.get("/api/auth/policy"),
    ]);
    setUsers(usersResponse.data);
    setMinimumLength(policyResponse.data.password_min_length);
  }

  useEffect(() => {
    let active = true;
    load()
      .catch((reason) => {
        if (active) setError(apiErrorMessage(reason, "Could not load accounts."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function changeRole(id: number, role: string) {
    setError("");
    setMessage("");
    setBusyUserId(id);
    try {
      await api.put(`/api/admin/users/${id}/role`, { role });
      await load();
      setMessage("Account role updated.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not update the account role."));
    } finally {
      setBusyUserId(null);
    }
  }

  async function createAccount(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (form.password.length < minimumLength) {
      setError(`Password must contain at least ${minimumLength} characters.`);
      return;
    }
    setCreating(true);
    try {
      await api.post("/api/auth/users", form);
      setForm({ name: "", email: "", password: "", role: "user" });
      await load();
      setMessage("Account created successfully.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Account creation failed."));
    } finally {
      setCreating(false);
    }
  }

  async function editAccount(account: Account) {
    const name = window.prompt("Account name", account.name);
    if (name === null) return;
    if (name.trim().length < 2) {
      setError("Account name must contain at least 2 characters.");
      return;
    }
    setError("");
    setMessage("");
    setBusyUserId(account.id);
    try {
      await api.patch(`/api/auth/users/${account.id}`, { name: name.trim() });
      await load();
      setMessage("Account name updated.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not update the account."));
    } finally {
      setBusyUserId(null);
    }
  }

  async function toggleActive(account: Account) {
    setError("");
    setMessage("");
    setBusyUserId(account.id);
    try {
      await api.patch(`/api/auth/users/${account.id}`, { is_active: !account.is_active });
      await load();
      setMessage(`Account ${account.is_active ? "deactivated" : "activated"}.`);
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not update account status."));
    } finally {
      setBusyUserId(null);
    }
  }

  async function removeAccount(account: Account) {
    if (!window.confirm(`Delete account ${account.email}? This cannot be undone.`)) return;
    setError("");
    setMessage("");
    setBusyUserId(account.id);
    try {
      await api.delete(`/api/auth/users/${account.id}`);
      await load();
      setMessage("Account deleted.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not delete the account."));
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <>
      <PageHeader title="User & Admin Management" description="Create accounts and manage role assignments" actions={<UserPlus size={18}/>}/>
      {error && <div className="alert error" role="alert">{error}</div>}
      {message && <div className="alert success" role="status">{message}</div>}
      <form className="card form-grid" onSubmit={createAccount}>
        <label>Full name<input required minLength={2} maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/></label>
        <label>Email<input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })}/></label>
        <label>Password<input type="password" minLength={minimumLength} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })}/><small>At least {minimumLength} characters.</small></label>
        <label>Account role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="user">USER</option><option value="admin">ADMIN</option></select></label>
        <div className="form-actions"><button className="primary" type="submit" disabled={creating}>{creating ? "Creating..." : "Create account"}</button></div>
      </form>
      {loading ? <div className="card settings-card" role="status">Loading accounts...</div> : users.length === 0
        ? <EmptyState title="No users found" description="Registered accounts will appear here."/>
        : <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          {users.map((account) => {
            const isSelf = account.id === currentUserId;
            const busy = busyUserId === account.id || busyUserId !== null;
            return <tr key={account.id}>
              <td><strong>{account.name}</strong>{isSelf&&<small>Current account</small>}</td>
              <td>{account.email}</td>
              <td><select aria-label={`Role for ${account.name}`} value={account.role} disabled={isSelf||busy} onChange={(event) => changeRole(account.id, event.target.value)}>
                <option value="user">USER</option><option value="admin">ADMIN</option>
              </select></td>
              <td><StatusBadge status={account.is_active ? "Active" : "Inactive"}>{account.is_active ? "Active" : "Inactive"}</StatusBadge></td>
              <td><div className="row-actions">
                <button className="button-quiet" onClick={() => editAccount(account)} disabled={busy}>Edit</button>
                <button className="button-quiet" onClick={() => toggleActive(account)} disabled={isSelf||busy}>{account.is_active ? "Deactivate" : "Activate"}</button>
                <button className="button-danger" onClick={() => removeAccount(account)} disabled={isSelf||busy}>Delete</button>
              </div></td>
            </tr>;
          })}
        </tbody></table></div></div>}
    </>
  );
}
