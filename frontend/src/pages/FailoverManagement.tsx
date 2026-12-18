import { useEffect, useState } from "react";
import { api } from "../services/api";
import { RefreshCw } from "lucide-react";
import { PieChart,Pie,Cell,Tooltip,ResponsiveContainer,RadialBarChart,RadialBar } from "recharts";
import { ChartCard, EmptyState, PageHeader, Timeline } from "../components/DesignSystem";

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
  <PageHeader title="Failover Management" description="Automatic reassignment and node recovery history" actions={role==="admin"?<span className="page-status"><RefreshCw size={16}/> Recovery monitoring</span>:undefined}/>
  {role==="admin"&&<div className="stats">
   {[["Total failures",stats.total_failures],["Active",stats.active_events],["Recovered",stats.recovered_tasks],["Failed recovery",stats.failed_recovery_attempts],["Avg recovery",`${stats.average_recovery_ms||0} ms`]].map(([l,v])=><div className="stat card" key={l as string}><div><span>{l}</span><strong>{v}</strong></div></div>)}
  </div>}
  {role==="admin"&&<div className="card node-form"><input type="number" placeholder="Task ID to retry" value={taskId} onChange={e=>setTaskId(e.target.value)}/><button className="primary" onClick={retry}>Retry failover</button></div>}
  {events.length>0&&<div className="chart-grid chart-grid-3">
   <ChartCard title="Recovery outcomes" subtitle="Recovered versus failed">
    <ResponsiveContainer width="100%" height={220}><PieChart><Pie data={[{name:"Recovered",value:events.filter(e=>e.status==="RECOVERED").length},{name:"Failed",value:events.filter(e=>e.status==="FAILED").length}]} dataKey="value" nameKey="name" innerRadius={55} outerRadius={78} paddingAngle={4}><Cell fill="#B298E7"/><Cell fill="#B91C1C"/></Pie><Tooltip/></PieChart></ResponsiveContainer>
   </ChartCard>
   <ChartCard title="Recovery success" subtitle="Radial recovery progress">
    <ResponsiveContainer width="100%" height={220}><RadialBarChart cx="50%" cy="55%" innerRadius="65%" outerRadius="100%" data={[{name:"Success",value:stats.recovered_tasks&&stats.total_failures?Math.round(stats.recovered_tasks/stats.total_failures*100):0,fill:"#B298E7"}]} startAngle={210} endAngle={-30}><RadialBar dataKey="value" background={{fill:"#F1ECF8"}}/><Tooltip/></RadialBarChart></ResponsiveContainer>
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
