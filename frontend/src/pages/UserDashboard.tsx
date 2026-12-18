import { useEffect, useState } from "react";
import { api } from "../services/api";
import { Boxes, Gauge, ShieldCheck, FileChartColumn } from "lucide-react";
import { AvatarStack, BentoExpand, BentoGrid, BentoTile, CalendarGrid, ProgressBar, ThemeSelector } from "../components/WorkspaceMotion";

export default function UserDashboard() {
 const [summary,setSummary]=useState<any>({});
 const [tasks,setTasks]=useState<any[]>([]);
 const [expanded,setExpanded]=useState<any>(null);
 const user=JSON.parse(localStorage.getItem("mec_user")||"{}");
 useEffect(()=>{
  Promise.all([api.get("/api/dashboard/user-summary"),api.get("/api/tasks")]).then(([a,b])=>{setSummary(a.data);setTasks(b.data)}).catch(()=>{});
 },[]);
 const cards=[
  {label:"Submitted tasks",value:summary.submitted_tasks||0,Icon:Boxes,detail:"Tasks submitted by your account"},
  {label:"Allocated tasks",value:summary.allocated_tasks||0,Icon:Gauge,detail:"Assigned, processing or completed"},
  {label:"Pending tasks",value:summary.pending_tasks||0,Icon:ShieldCheck,detail:"Awaiting allocation or processing"},
  {label:"Own reports",value:summary.own_reports||0,Icon:FileChartColumn,detail:"Reports created for your account"},
 ];
 const completed=tasks.filter(t=>t.status==="COMPLETED").length;
 const progress=tasks.length?Math.round(completed/tasks.length*100):0;
 return <>
 <div className="page-title"><div><h1>User Dashboard</h1><p>Your tasks, permitted network statistics, and reports</p></div><ThemeSelector/></div>
 <BentoGrid>
  {cards.map((card,i)=><BentoTile key={card.label} layoutId={`user-${i}`} className="bento-metric" onClick={()=>setExpanded({...card,index:i})}>
   <div className="stat-icon"><card.Icon size={20}/></div><div><span>{card.label}</span><strong>{card.value}</strong><small>{card.detail}</small></div>
  </BentoTile>)}
  <BentoTile className="bento-progress" layoutId="user-progress"><h2>My task progress</h2><ProgressBar label="Completed" value={progress} totalLabel={`${completed} of ${tasks.length} tasks completed`}/></BentoTile>
  <BentoTile className="bento-team" layoutId="user-team"><h2>My workspace identity</h2><AvatarStack users={[{name:user.name||"User",role:user.role}]}/></BentoTile>
  <BentoTile className="bento-chart" layoutId="user-network"><h2>Permitted network performance</h2>
   <div className="network-values"><div><span>Average latency</span><strong>{summary.average_latency||0} ms</strong></div><div><span>Packet loss</span><strong>{summary.packet_loss||0}%</strong></div></div>
  </BentoTile>
 </BentoGrid>
 <div className="workspace-section dashboard-calendar-row"><CalendarGrid activities={tasks.map(t=>({created_at:t.created_at}))}/></div>
 {expanded&&<BentoExpand layoutId={`user-${expanded.index}`} onClose={()=>setExpanded(null)} tile={<div className="expanded-metric"><span>{expanded.label}</span><strong>{expanded.value}</strong></div>}>
  <p>{expanded.detail}</p>
 </BentoExpand>}
 </>;
}
