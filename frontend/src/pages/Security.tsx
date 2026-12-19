import { useEffect, useMemo, useState } from "react";
import { Bell, ShieldCheck } from "lucide-react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { ChartCard, EmptyState, PageHeader, StatusBadge, Heatmap, Timeline, DonutChart } from "../components/DesignSystem";

type SecurityEvent = {
  id: number;
  event_type: string;
  severity: string;
  source_ip: string;
  description: string;
  status: string;
  created_at: string;
  is_read: boolean;
};

export default function Security() {
  const role = (JSON.parse(localStorage.getItem("mec_user") || "{}").role || "user").toLowerCase();
  const isAdmin = role === "admin";
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [blocked, setBlocked] = useState<any[]>([]);
  const [ip, setIp] = useState("");
  const [reason, setReason] = useState("Suspicious activity");
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const [eventsResponse, preferencesResponse] = await Promise.all([
      api.get("/api/security/events"),
      api.get("/api/auth/preferences"),
    ]);
    setEvents(eventsResponse.data);
    setMuted(!preferencesResponse.data.notifications_enabled || !preferencesResponse.data.security_alerts);
    if (isAdmin) setBlocked((await api.get("/api/security/blocked")).data);
  }

  useEffect(() => {
    let active = true;
    load()
      .catch((reason) => {
        if (active) setError(apiErrorMessage(reason, "Could not load security events."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function block(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusyAction("block");
    try {
      await api.post("/api/security/block-ip", { ip_address: ip.trim(), reason: reason.trim() });
      setIp("");
      await load();
      setMessage("IP address blocked.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not block the IP address."));
    } finally {
      setBusyAction(null);
    }
  }

  async function markRead(eventId: number) {
    setError("");
    setMessage("");
    setBusyAction(`read-${eventId}`);
    try {
      await api.post(`/api/security/events/${eventId}/read`);
      setEvents((current) => current.map((event) => event.id === eventId ? { ...event, is_read: true } : event));
      setMessage("Notification marked as read.");
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not update notification status."));
    } finally {
      setBusyAction(null);
    }
  }

  async function unblock(ipAddress: string) {
    if (!window.confirm(`Unblock ${ipAddress}?`)) return;
    setError("");
    setMessage("");
    setBusyAction(`unblock-${ipAddress}`);
    try {
      await api.post("/api/security/unblock-ip", { ip_address: ipAddress, reason: "Unblocked by administrator" });
      await load();
      setMessage(`${ipAddress} was unblocked.`);
    } catch (reason) {
      setError(apiErrorMessage(reason, "Could not unblock the IP address."));
    } finally {
      setBusyAction(null);
    }
  }

  const severity = useMemo(() => ["High", "Medium", "Low"].map((name) => ({
    name,
    value: events.filter((event) => event.severity === name).length,
    color: name === "High" ? "#B42332" : name === "Medium" ? "#F5B8D5" : "#B8E3E9",
  })).filter((item) => item.value > 0), [events]);
  const recentEvents = events.slice(0, 12);
  const eventLabels = recentEvents.map((event, index) => event.created_at
    ? new Date(event.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : `#${index + 1}`);

  return (
    <>
      <PageHeader
        title={isAdmin ? "Security Center" : "Notifications"}
        description="Review in-app security events and their read status"
        actions={isAdmin ? <span className="page-status"><Bell size={16}/> {events.filter((event) => event.status === "Open").length} open alerts</span> : undefined}
      />
      {error && <div className="alert error" role="alert">{error}</div>}
      {message && <div className="alert success" role="status">{message}</div>}
      {isAdmin && (
        <form className="card form-inline" onSubmit={block}>
          <label>IP address<input required value={ip} onChange={(event) => setIp(event.target.value)} placeholder="192.0.2.1" maxLength={45}/></label>
          <label>Reason<input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={255}/></label>
          <button className="button-danger-solid" type="submit" disabled={busyAction !== null}>
            <ShieldCheck size={16}/>{busyAction === "block" ? "Blocking..." : "Block IP"}
          </button>
        </form>
      )}
      {loading ? <div className="card settings-card" role="status">Loading security events...</div> : (
        <>
          {muted && <div className="alert" role="status">In-app security notifications are muted in your preferences. Update them in Settings to resume this feed.</div>}
          {events.length === 0 ? (
            <EmptyState
              title={muted ? "Notifications muted" : "No security events"}
              description={muted ? "Saved events remain available after notifications are enabled." : "No rule-based incidents have been recorded."}
            />
          ) : (
            <>
              <div className="chart-grid chart-grid-3">
                <ChartCard title="Incident timeline" subtitle="Most recent incidents">
                  <Timeline items={events.slice(0, 12).map((event) => ({
                    title: event.event_type,
                    detail: event.description,
                    status: event.status,
                    time: event.created_at,
                  }))}/>
                </ChartCard>
                <ChartCard title="Threat severity" subtitle="Recorded incidents by severity">
                  <DonutChart data={severity} totalLabel="Incidents"/>
                </ChartCard>
                <ChartCard title="Incident severity heatmap" subtitle="Recorded severity for each recent event">
                  <Heatmap rows={[
                    { label: "High", values: recentEvents.map((event) => Number(event.severity === "High")) },
                    { label: "Medium", values: recentEvents.map((event) => Number(event.severity === "Medium")) },
                    { label: "Low", values: recentEvents.map((event) => Number(event.severity === "Low")) },
                  ]} columns={eventLabels}/>
                </ChartCard>
              </div>
              <div className="table-card card"><div className="table-scroll"><table><thead><tr>
                <th>Event</th><th>Severity</th><th>Source IP</th><th>Description</th><th>Status</th><th>Notification</th>
              </tr></thead><tbody>
                {events.map((event) => <tr key={event.id}>
                  <td><strong>{event.event_type}</strong></td>
                  <td><StatusBadge status={event.severity}/></td>
                  <td>{event.source_ip}</td><td>{event.description}</td>
                  <td><StatusBadge status={event.status}/></td>
                  <td>{event.is_read
                    ? <StatusBadge status="Read"/>
                    : <button className="button-quiet" onClick={() => markRead(event.id)} disabled={busyAction !== null}>
                        {busyAction === `read-${event.id}` ? "Saving..." : "Mark read"}
                      </button>}
                  </td>
                </tr>)}
              </tbody></table></div></div>
            </>
          )}
          {isAdmin && <section className="settings-section">
            <h2>Blocked IP addresses</h2>
            {blocked.length === 0 ? <EmptyState title="No blocked IPs" description="Blocked addresses will appear here."/> :
              <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>IP address</th><th>Reason</th><th>Added</th><th>Action</th></tr></thead><tbody>
                {blocked.map((entry) => <tr key={entry.id}>
                  <td><strong>{entry.ip_address}</strong></td><td>{entry.reason}</td><td>{new Date(entry.created_at).toLocaleString()}</td>
                  <td><button className="button-quiet" onClick={() => unblock(entry.ip_address)} disabled={busyAction !== null}>
                    {busyAction === `unblock-${entry.ip_address}` ? "Updating..." : "Unblock"}
                  </button></td>
                </tr>)}
              </tbody></table></div></div>}
          </section>}
        </>
      )}
    </>
  );
}
