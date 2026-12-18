import { useEffect, useState } from "react";
import { api } from "../services/api";
import { PageHeader, EmptyState } from "../components/DesignSystem";

export default function AdminAudit(){
 const [logs,setLogs]=useState<any[]>([]);
 useEffect(()=>{api.get("/api/admin/audit-logs").then(r=>setLogs(r.data)).catch(()=>{})},[]);
 return <><PageHeader title="Audit Logs" description="Administrative activity history"/>
 {logs.length===0?<EmptyState title="No audit events" description="Administrative actions will appear here."/>:
 <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>Action</th><th>Details</th><th>User ID</th><th>Time</th></tr></thead><tbody>{logs.map(l=><tr key={l.id}><td><strong>{l.action}</strong></td><td>{l.details}</td><td>{l.user_id||"-"}</td><td>{new Date(l.created_at).toLocaleString()}</td></tr>)}</tbody></table></div></div>}</>;
}
