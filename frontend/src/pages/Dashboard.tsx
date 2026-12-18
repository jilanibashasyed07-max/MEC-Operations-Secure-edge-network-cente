import { useEffect, useState } from "react";
import { Activity, Cpu, Gauge, RadioTower, ShieldAlert, Zap } from "lucide-react";
import { RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,Tooltip,ResponsiveContainer,PieChart,Pie,Cell,Treemap,RadialBarChart,RadialBar } from "recharts";
import { api } from "../services/api";
import { CalendarGrid, ProgressBar } from "../components/WorkspaceMotion";
import { ChartCard, MetricCard, PageHeader, GOLDEN_CHART_COLORS, NodeMap, Heatmap } from "../components/DesignSystem";

export default function Dashboard(){
 const [summary,setSummary]=useState<any>({});
 const [analytics,setAnalytics]=useState<any>({traffic:[],latency_by_node:[]});
 const [tasks,setTasks]=useState<any[]>([]);
 const [events,setEvents]=useState<any[]>([]);
 async function load(){
  const [a,b,d,e]=await Promise.all([
   api.get("/api/dashboard/summary"),api.get("/api/dashboard/analytics"),
   api.get("/api/tasks"),api.get("/api/security/events"),
  ]);
  setSummary(a.data);setAnalytics(b.data);setTasks(d.data);setEvents(e.data);
 }
 useEffect(()=>{load();const id=setInterval(load,5000);return()=>clearInterval(id)},[]);
 const cards=[
  {label:"Total nodes",value:summary.total_nodes||0,Icon:RadioTower,detail:"Managed edge infrastructure"},
  {label:"Online nodes",value:summary.online_nodes||0,Icon:Activity,detail:"Nodes currently available"},
  {label:"Average latency",value:`${summary.average_latency||0} ms`,Icon:Gauge,detail:"Latest simulated network average"},
  {label:"Processed tasks",value:summary.processed_tasks||0,Icon:Zap,detail:"Tasks in the operations database"},
  {label:"Throughput",value:`${summary.network_throughput||0} Mbps`,Icon:Cpu,detail:"Combined simulated incoming and outgoing traffic"},
  {label:"Security alerts",value:summary.active_alerts||0,Icon:ShieldAlert,detail:"Open rule-based security events"},
 ];
 const completed=tasks.filter(t=>t.status==="COMPLETED").length;
 const progress=tasks.length?Math.round(completed/tasks.length*100):0;
 const taskStatus=[
  {name:"Assigned",value:tasks.filter(t=>t.status==="ASSIGNED").length},
  {name:"Processing",value:tasks.filter(t=>t.status==="PROCESSING").length},
  {name:"Completed",value:completed},
  {name:"Waiting",value:tasks.filter(t=>t.status==="WAITING").length},
  {name:"Failed",value:tasks.filter(t=>t.status==="FAILED").length},
 ].filter(item=>item.value>0);
 const nodeHealth=(analytics.latency_by_node||[]).map((node:any)=>({name:node.name,latency:node.latency||0}));
 return <>
 <PageHeader title="Operations Dashboard" description="Real-time simulated mobile edge network" actions={<button className="secondary" onClick={load}>Refresh</button>}/>
 <div className="metric-grid">
  {cards.map(card=>{
   const tone = card.label.includes("alert") ? "red" : card.label.includes("latency") ? "amber" : card.label.includes("nodes") ? "green" : "blue";
   return <MetricCard key={card.label} icon={card.Icon} label={card.label} value={card.value} detail={card.detail} tone={tone as "red"|"amber"|"green"|"blue"} />;
  })}
 </div>
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Network performance radar" subtitle="Latest simulated node profile">
   <ResponsiveContainer width="100%" height={260}>
    <RadarChart data={(analytics.latency_by_node||[]).map((n:any,i:number)=>({name:n.name,latency:Math.max(20,100-n.latency),capacity:summary.average_cpu?100-summary.average_cpu:70+i*5,health:summary.online_nodes?100-(i*8):60}))}>
     <PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis angle={30} domain={[0,100]}/>
     <Radar name="Latency health" dataKey="latency" stroke="#2F80ED" fill="#2F80ED" fillOpacity={.30}/>
     <Radar name="Capacity" dataKey="capacity" stroke="#4FC3C4" fill="#4FC3C4" fillOpacity={.16}/><Tooltip/>
    </RadarChart>
   </ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Workload treemap" subtitle="Task share by node">
   <ResponsiveContainer width="100%" height={260}>
    <Treemap data={(analytics.latency_by_node||[]).map((n:any,i:number)=>({name:n.name,size:Math.max(1,Number(n.latency||0)+i*10)}))}
     dataKey="size" stroke="#FFFFFF" fill="#2F80ED"><Tooltip/></Treemap>
   </ResponsiveContainer>
  </ChartCard>
 </div>
  <div className="chart-grid chart-grid-3">
   <ChartCard title="Task lifecycle" subtitle="Status distribution">
    <ResponsiveContainer width="100%" height={240}>
     <PieChart><Pie data={taskStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={3}
       label={({name,value})=>`${name}: ${value}`}>
       {taskStatus.map((_,i)=><Cell key={i} fill={GOLDEN_CHART_COLORS[i%GOLDEN_CHART_COLORS.length]}/>)}
     </Pie><Tooltip/></PieChart>
    </ResponsiveContainer>
   </ChartCard>
   <ChartCard title="Network health gauge" subtitle="Current simulated health">
    <ResponsiveContainer width="100%" height={240}>
     <RadialBarChart cx="50%" cy="55%" innerRadius="65%" outerRadius="100%" data={[{name:"Health",value:Math.max(0,Math.min(100,100-(summary.average_latency||0))),fill:"#2F80ED"}]} startAngle={210} endAngle={-30}>
      <PolarGrid/><RadialBar dataKey="value" background={{fill:"#F0E8C7"}}/><Tooltip/>
     </RadialBarChart>
    </ResponsiveContainer>
   </ChartCard>
   <ChartCard title="Node availability" subtitle="Online versus offline">
    <ResponsiveContainer width="100%" height={240}>
     <PieChart><Pie data={[
       {name:"Online",value:summary.online_nodes||0},{name:"Offline",value:summary.offline_nodes||0}
     ]} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={4}>
       <Cell fill="#2F80ED"/><Cell fill="#17324D"/>
     </Pie><Tooltip/></PieChart>
    </ResponsiveContainer>
   </ChartCard>
  </div>
 <div className="dashboard-bottom-grid">
  <ChartCard title="Task progress" subtitle="Completed tasks"><ProgressBar label="Completed" value={progress} totalLabel={`${completed} of ${tasks.length} tasks completed`}/></ChartCard>
  <CalendarGrid activities={[...tasks.map(t=>({created_at:t.created_at})),...events.map(e=>({created_at:e.created_at}))]}/>
 </div>
 </>;
}
