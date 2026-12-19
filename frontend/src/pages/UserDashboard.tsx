import { useEffect, useState } from "react";
import { api } from "../services/api";
import { Boxes, Gauge, ShieldCheck, FileChartColumn } from "lucide-react";
import { CalendarGrid, ProgressBar } from "../components/WorkspaceMotion";
import { ChartCard, MetricCard, PageHeader, MEC_CHART_COLORS, EmptyState } from "../components/DesignSystem";
import { PieChart,Pie,Cell,ResponsiveContainer,Tooltip,RadialBarChart,RadialBar } from "recharts";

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
 const statusData=[
  {name:"Assigned",value:tasks.filter(t=>t.status==="ASSIGNED").length},
  {name:"Processing",value:tasks.filter(t=>t.status==="PROCESSING").length},
  {name:"Completed",value:completed},
  {name:"Waiting",value:tasks.filter(t=>t.status==="WAITING").length},
  {name:"Failed",value:tasks.filter(t=>t.status==="FAILED").length},
 ].filter(item=>item.value>0);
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
 <div className="chart-grid chart-grid-2">
  <ChartCard title="My task status" subtitle="Personal task distribution">
   {statusData.length===0?<EmptyState title="No task data" description="Your task status distribution will appear after you submit a task."/>:
   <ResponsiveContainer width="100%" height={260}>
    <PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3}
      label={({name,value})=>`${name}: ${value}`}>
      {statusData.map((_,i)=><Cell key={i} fill={MEC_CHART_COLORS[i%MEC_CHART_COLORS.length]}/>)}
    </Pie><Tooltip/></PieChart>
   </ResponsiveContainer>}
  </ChartCard>
  <ChartCard title="Personal activity" subtitle="Current task counts">
   {statusData.length===0?<EmptyState title="No activity data" description="Activity rings will appear after your tasks are recorded."/>:
   <ResponsiveContainer width="100%" height={260}>
    <RadialBarChart cx="50%" cy="55%" innerRadius="45%" outerRadius="100%" data={statusData.map((item,i)=>({name:item.name,value:item.value,fill:MEC_CHART_COLORS[i%MEC_CHART_COLORS.length]}))} startAngle={210} endAngle={-30}>
     <RadialBar dataKey="value" background={{fill:"#F5F0FA"}}/><Tooltip/>
    </RadialBarChart>
   </ResponsiveContainer>}
  </ChartCard>
 </div>
 <CalendarGrid activities={tasks.map(t=>({created_at:t.created_at}))}/>
 </>;
}
