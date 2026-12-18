import { useEffect, useState } from "react";
import { Activity, Cpu, Gauge, RadioTower, ShieldAlert, Zap } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from "recharts";
import { api } from "../services/api";
import { AvatarStack, BentoExpand, BentoGrid, BentoTile, CalendarGrid, ProgressBar, ThemeSelector } from "../components/WorkspaceMotion";

export default function Dashboard(){
 const [summary,setSummary]=useState<any>({});
 const [analytics,setAnalytics]=useState<any>({traffic:[],latency_by_node:[]});
 const [users,setUsers]=useState<any[]>([]);
 const [tasks,setTasks]=useState<any[]>([]);
 const [events,setEvents]=useState<any[]>([]);
 const [expanded,setExpanded]=useState<any>(null);
 async function load(){
  const [a,b,c,d,e]=await Promise.all([
   api.get("/api/dashboard/summary"),api.get("/api/dashboard/analytics"),
   api.get("/api/auth/users"),api.get("/api/tasks"),api.get("/api/security/events"),
  ]);
  setSummary(a.data);setAnalytics(b.data);setUsers(c.data);setTasks(d.data);setEvents(e.data);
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
 <div className="page-title"><div><h1>Operations Dashboard</h1><p>Real-time simulated mobile edge network</p></div>
  <div className="page-actions"><ThemeSelector/><button className="secondary" onClick={load}>Refresh</button></div></div>
 <BentoGrid>
  {cards.map((card,i)=><BentoTile key={card.label} layoutId={`admin-${i}`} className={`bento-metric bento-size-${(i%4)+1}`}
   onClick={()=>setExpanded({...card,index:i})}>
   <div className="stat-icon"><card.Icon size={20}/></div><div><span>{card.label}</span><strong>{card.value}</strong><small>{card.detail}</small></div>
  </BentoTile>)}
  <BentoTile className="bento-chart" layoutId="admin-throughput" onClick={()=>setExpanded({label:"Network throughput",value:`${summary.network_throughput||0} Mbps`,Icon:Cpu})}>
   <h2>Network throughput</h2><ResponsiveContainer width="100%" height={230}>
    <AreaChart data={analytics.traffic}><defs><linearGradient id="cyan" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--accent)" stopOpacity={.35}/><stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/></linearGradient></defs>
    <CartesianGrid strokeDasharray="3 3" stroke="#e7eef5"/><XAxis dataKey="time" hide/><YAxis/><Tooltip/><Area type="monotone" dataKey="incoming" stroke="var(--accent)" fill="url(#cyan)"/><Area type="monotone" dataKey="outgoing" stroke="#06b6d4" fill="none"/></AreaChart></ResponsiveContainer>
  </BentoTile>
  <BentoTile className="bento-chart" layoutId="admin-latency">
   <h2>Latency by edge node</h2><ResponsiveContainer width="100%" height={230}><BarChart data={analytics.latency_by_node}><CartesianGrid strokeDasharray="3 3" stroke="#e7eef5"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="latency" fill="var(--accent)" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer>
  </BentoTile>
  <BentoTile className="bento-team" layoutId="admin-team"><h2>Operations team</h2><AvatarStack users={users}/></BentoTile>
  <BentoTile className="bento-progress" layoutId="admin-progress"><h2>Task progress</h2><ProgressBar label="Completed tasks" value={progress} totalLabel={`${completed} of ${tasks.length} tasks completed`}/></BentoTile>
 </BentoGrid>
 <div className="workspace-section dashboard-calendar-row"><CalendarGrid activities={[...tasks.map(t=>({created_at:t.created_at})),...events.map(e=>({created_at:e.created_at}))]}/></div>
 {expanded&&<BentoExpand layoutId={`admin-${expanded.index??""}`} onClose={()=>setExpanded(null)} tile={<div className="expanded-metric"><span>{expanded.label}</span><strong>{expanded.value}</strong></div>}>
  <p>{expanded.detail||"Live detail calculated from current backend records."}</p>
  {analytics.traffic.length>0&&<ResponsiveContainer width="100%" height={220}><AreaChart data={analytics.traffic}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="time" hide/><YAxis/><Tooltip/><Area type="monotone" dataKey="incoming" stroke="var(--accent)" fill="var(--accent-wash)"/></AreaChart></ResponsiveContainer>}
 </BentoExpand>}
 </>;
}
