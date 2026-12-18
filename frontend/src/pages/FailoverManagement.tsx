import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function FailoverManagement(){
 const role=(JSON.parse(localStorage.getItem("mec_user")||"{}").role||"user").toLowerCase();
 const [stats,setStats]=useState<any>({});
 const [events,setEvents]=useState<any[]>([]);
 const [taskId,setTaskId]=useState("");
 async function load(){
  const [s,e]=await Promise.all([api.get("/api/failover/statistics"),api.get("/api/failover/events")]);
  setStats(s.data); setEvents(e.data);
 }
 useEffect(()=>{load()},[]);
 async function retry(){
  if(!taskId)return;
  await api.post("/api/failover/retry",{task_id:Number(taskId)}); setTaskId(""); load();
 }
 return <>
  <div className="page-title"><div><h1>Failover Management</h1><p>Automatic reassignment and node recovery history</p></div></div>
  {role==="admin"&&<div className="stats">
   {[["Total failures",stats.total_failures],["Active",stats.active_events],["Recovered",stats.recovered_tasks],["Failed recovery",stats.failed_recovery_attempts],["Avg recovery",`${stats.average_recovery_ms||0} ms`]].map(([l,v])=><div className="stat card" key={l as string}><div><span>{l}</span><strong>{v}</strong></div></div>)}
  </div>}
  {role==="admin"&&<div className="card node-form"><input type="number" placeholder="Task ID to retry" value={taskId} onChange={e=>setTaskId(e.target.value)}/><button className="primary" onClick={retry}>Retry failover</button></div>}
  <div className="table card"><table><thead><tr><th>Task</th><th>Previous node</th><th>Replacement node</th><th>Reason</th><th>Status</th><th>Recovery</th></tr></thead><tbody>
  {events.map(e=><tr key={e.id}><td>#{e.task_id}</td><td>{e.previous_node_id||"-"}</td><td>{e.replacement_node_id||"-"}</td><td>{e.reason}</td><td><span className={`badge ${e.status==="RECOVERED"?"green":"red"}`}>{e.status}</span></td><td>{e.recovery_duration_ms} ms</td></tr>)}
  </tbody></table></div>
 </>
}
