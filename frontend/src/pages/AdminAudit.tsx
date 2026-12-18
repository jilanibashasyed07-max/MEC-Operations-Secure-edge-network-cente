import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function AdminAudit(){
 const [logs,setLogs]=useState<any[]>([]);
 useEffect(()=>{api.get("/api/admin/audit-logs").then(r=>setLogs(r.data)).catch(()=>{})},[]);
 return <><div className="page-title"><div><h1>Audit Logs</h1><p>Administrative activity history</p></div></div>
 <div className="table card"><table><thead><tr><th>Action</th><th>Details</th><th>User ID</th><th>Time</th></tr></thead><tbody>{logs.map(l=><tr key={l.id}><td>{l.action}</td><td>{l.details}</td><td>{l.user_id||"-"}</td><td>{new Date(l.created_at).toLocaleString()}</td></tr>)}</tbody></table></div></>;
}
