import { useEffect, useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { RefreshCw } from "lucide-react";
import { ChartCard, EmptyState, PageHeader, Timeline, DonutChart, RadialGauge, SUCCESS_BANDS } from "../components/DesignSystem";

export default function FailoverManagement(){
 const role=(JSON.parse(localStorage.getItem("mec_user")||"{}").role||"user").toLowerCase();
 const [stats,setStats]=useState<any>({});
 const [events,setEvents]=useState<any[]>([]);
 const [taskId,setTaskId]=useState("");
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 async function load(){
  const [s,e]=await Promise.all([api.get("/api/failover/statistics"),api.get("/api/failover/events")]);
  setStats(s.data); setEvents(e.data);
 }
 useEffect(()=>{let active=true;load().catch(reason=>{if(active)setError(apiErrorMessage(reason,"Could not load failover data."))}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
 async function retry(event:React.FormEvent){
  event.preventDefault();
  if(!taskId||saving)return;
  setError("");setMessage("");setSaving(true);
  try{
   const {data}=await api.post("/api/failover/retry",{task_id:Number(taskId)});
   setTaskId("");
   setMessage(data.status==="RECOVERED"?`Task #${data.task_id} recovered successfully.`:`Retry completed with status ${data.status}.`);
   try{await load()}catch(reason){setError(`Retry finished, but failover history could not refresh: ${apiErrorMessage(reason,"refresh failed.")}`)}
  }catch(reason){setError(apiErrorMessage(reason,"Failover retry failed."))}
  finally{setSaving(false)}
 }
 const recoveryOutcomes=Object.entries(events.reduce((counts:any,event:any)=>{
  counts[event.status]=(counts[event.status]||0)+1;return counts;
 },{})).map(([name,value])=>({name,value:Number(value),color:String(name).includes("RECOVER")?"#4D8A68":String(name).includes("FAIL")?"#B42332":"#B298E7"}));
 const recoveryRate=stats.total_failures?Math.min(100,Math.round((stats.recovered_tasks/stats.total_failures)*100)):0;
 return <>
  <PageHeader title="Failover Management" description="Automatic reassignment and node recovery history" actions={role==="admin"?<span className="page-status"><RefreshCw size={16}/> Recovery monitoring</span>:undefined}/>
  {error&&<div className="alert error" role="alert">{error}</div>}{message&&<div className="alert success" role="status">{message}</div>}
  {role==="admin"&&<div className="stats">
   {[["Total failures",stats.total_failures],["Active",stats.active_events],["Recovered",stats.recovered_tasks],["Failed recovery",stats.failed_recovery_attempts],["Avg recovery",`${stats.average_recovery_ms||0} ms`]].map(([l,v])=><div className="stat card" key={l as string}><div><span>{l}</span><strong>{v}</strong></div></div>)}
  </div>}
  {role==="admin"&&<form className="card node-form" onSubmit={retry}><label>Task ID<input type="number" min="1" required placeholder="Task ID to retry" value={taskId} onChange={e=>setTaskId(e.target.value)}/></label><button className="primary" type="submit" disabled={saving}>{saving?"Retrying...":"Retry failover"}</button></form>}
  {loading&&<div className="card settings-card" role="status">Loading failover data...</div>}
  {events.length>0&&<div className="chart-grid chart-grid-3">
   <ChartCard title="Recovery outcomes" subtitle="Event totals by outcome">
    <DonutChart data={recoveryOutcomes} totalLabel="Events"/>
   </ChartCard>
   <ChartCard title="Recovery success" subtitle="Radial recovery progress">
    <RadialGauge label="Recovery success" value={recoveryRate} bands={SUCCESS_BANDS}/>
   </ChartCard>
   <ChartCard title="Failover timeline" subtitle="Recent recovery events">
    <Timeline items={events.slice(0,8).map(e=>({title:`Task #${e.task_id}`,detail:e.reason,status:e.status,time:e.created_at}))}/>
   </ChartCard>
  </div>}
  {events.length===0?<EmptyState title="No failover events" description="Node failures and recovery attempts will appear here."/>:<div className="table-card card"><div className="table-scroll"><table><thead><tr><th>Task</th><th>Previous node</th><th>Replacement node</th><th>Reason</th><th>Status</th><th>Recovery</th></tr></thead><tbody>
  {events.map(e=><tr key={e.id}><td>#{e.task_id}</td><td>{e.previous_node_id||"-"}</td><td>{e.replacement_node_id||"-"}</td><td>{e.reason}</td><td><span className={`badge ${e.status==="RECOVERED"?"green":"red"}`}>{e.status}</span></td><td>{e.recovery_duration_ms} ms</td></tr>)}
  </tbody></table></div></div>}
 </>
}
