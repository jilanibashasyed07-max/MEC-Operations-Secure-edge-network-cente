import { useEffect, useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { Boxes, Gauge, ShieldCheck, FileChartColumn } from "lucide-react";
import { CalendarGrid, ProgressBar } from "../components/WorkspaceMotion";
import { ChartCard, MetricCard, PageHeader, EmptyState, DonutChart, Timeline } from "../components/DesignSystem";

export default function UserDashboard() {
 const [summary,setSummary]=useState<any>({});
 const [tasks,setTasks]=useState<any[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  Promise.all([api.get("/api/dashboard/user-summary"),api.get("/api/tasks")])
   .then(([a,b])=>{if(active){setSummary(a.data);setTasks(b.data);setError("")}})
   .catch(reason=>{if(active)setError(apiErrorMessage(reason,"Could not load your dashboard data."))})
   .finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[]);
 const cards=[
  {label:"Submitted tasks",value:summary.submitted_tasks||0,Icon:Boxes,detail:"Tasks submitted by your account"},
  {label:"Allocated tasks",value:summary.allocated_tasks||0,Icon:Gauge,detail:"Assigned, processing or completed"},
  {label:"Pending tasks",value:summary.pending_tasks||0,Icon:ShieldCheck,detail:"Awaiting allocation or processing"},
  {label:"Own reports",value:summary.own_reports||0,Icon:FileChartColumn,detail:"Reports created for your account"},
 ];
 const completed=tasks.filter(t=>t.status==="COMPLETED").length;
 const progress=tasks.length?Math.round(completed/tasks.length*100):0;
 const statusData=[
  {name:"Assigned",value:tasks.filter(t=>t.status==="ASSIGNED").length},
  {name:"Processing",value:tasks.filter(t=>t.status==="PROCESSING").length},
  {name:"Completed",value:completed},
  {name:"Waiting",value:tasks.filter(t=>t.status==="WAITING").length},
  {name:"Failed",value:tasks.filter(t=>t.status==="FAILED").length},
 ].filter(item=>item.value>0).map(item=>({...item,color:item.name==="Failed"?"#B42332":item.name==="Completed"?"#4D8A68":undefined}));
 return <>
 <PageHeader title="User Dashboard" description="Your tasks, permitted network statistics and reports"/>
 {error&&<div className="alert error" role="alert">{error}</div>}
 {loading&&<div className="card settings-card" role="status">Loading your dashboard...</div>}
 <div className="metric-grid">
  {cards.map(card=>{
   const tone = card.label.includes("Allocated") ? "green" : card.label.includes("Pending") ? "amber" : "blue";
   return <MetricCard key={card.label} icon={card.Icon} label={card.label} value={card.value} detail={card.detail} tone={tone as "green"|"amber"|"blue"} />;
  })}
 </div>
 <div className="chart-grid chart-grid-2">
  <ChartCard title="My task progress" subtitle="Completed tasks"><ProgressBar label="Completed" value={progress} totalLabel={`${completed} of ${tasks.length} tasks completed`}/></ChartCard>
  <ChartCard title="Permitted network performance" subtitle="Simulated metrics"><div className="network-values"><div><span>Average latency</span><strong>{summary.average_latency||0} ms</strong></div><div><span>Packet loss</span><strong>{summary.packet_loss||0}%</strong></div></div></ChartCard>
 </div>
 <div className="chart-grid chart-grid-2">
  <ChartCard title="My task status" subtitle="Personal task distribution">
   {statusData.length===0?<EmptyState title="No task data" description="Your task status distribution will appear after you submit a task."/>:
    <DonutChart data={statusData} totalLabel="Tasks"/>}
  </ChartCard>
  <ChartCard title="Recent task activity" subtitle="Your latest task records">
   {tasks.length===0?<EmptyState title="No activity data" description="Recent task updates will appear here."/>:
    <Timeline items={tasks.slice(0,8).map(task=>({title:task.title||`Task #${task.id}`,detail:`${task.task_type} · ${task.status}`,status:task.status,time:task.created_at}))}/>}
  </ChartCard>
 </div>
 <CalendarGrid activities={tasks.map(t=>({created_at:t.created_at}))}/>
 </>;
}
