import { useEffect, useState } from "react";
import { Activity, Cpu, Gauge, RadioTower, ShieldAlert, Zap } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from "recharts";
import { api } from "../services/api";
import { CalendarGrid, ProgressBar } from "../components/WorkspaceMotion";
import { ChartCard, MetricCard, PageHeader } from "../components/DesignSystem";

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
 return <>
 <PageHeader title="Operations Dashboard" description="Real-time simulated mobile edge network" actions={<button className="secondary" onClick={load}>Refresh</button>}/>
 <div className="metric-grid">
  {cards.map(card=>{
   const tone = card.label.includes("alert") ? "red" : card.label.includes("latency") ? "amber" : card.label.includes("nodes") ? "green" : "blue";
   return <MetricCard key={card.label} icon={card.Icon} label={card.label} value={card.value} detail={card.detail} tone={tone as "red"|"amber"|"green"|"blue"} />;
  })}
 </div>
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Network throughput" subtitle="Incoming and outgoing traffic">
   <ResponsiveContainer width="100%" height={260}>
    <AreaChart data={analytics.traffic}><defs><linearGradient id="cyan" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--accent)" stopOpacity={.35}/><stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/></linearGradient></defs>
    <CartesianGrid strokeDasharray="3 3" stroke="#e7eef5"/><XAxis dataKey="time" hide/><YAxis/><Tooltip/><Area type="monotone" dataKey="incoming" stroke="var(--accent)" fill="url(#cyan)"/><Area type="monotone" dataKey="outgoing" stroke="#06b6d4" fill="none"/></AreaChart></ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Latency by edge node" subtitle="Simulated latency in milliseconds">
   <ResponsiveContainer width="100%" height={260}><BarChart data={analytics.latency_by_node}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="latency" fill="var(--accent)" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer>
  </ChartCard>
 </div>
 <div className="dashboard-bottom-grid">
  <ChartCard title="Task progress" subtitle="Completed tasks"><ProgressBar label="Completed" value={progress} totalLabel={`${completed} of ${tasks.length} tasks completed`}/></ChartCard>
  <CalendarGrid activities={[...tasks.map(t=>({created_at:t.created_at})),...events.map(e=>({created_at:e.created_at}))]}/>
 </div>
 </>;
}
