import { useEffect, useState } from "react";
import { api } from "../services/api";
import { Boxes, Gauge, ShieldCheck, FileChartColumn } from "lucide-react";
import { CalendarGrid, ProgressBar } from "../components/WorkspaceMotion";
import { ChartCard, MetricCard, PageHeader } from "../components/DesignSystem";

export default function UserDashboard() {
 const [summary,setSummary]=useState<any>({});
 const [tasks,setTasks]=useState<any[]>([]);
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
 <PageHeader title="User Dashboard" description="Your tasks, permitted network statistics and reports"/>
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
 <CalendarGrid activities={tasks.map(t=>({created_at:t.created_at}))}/>
 </>;
}
