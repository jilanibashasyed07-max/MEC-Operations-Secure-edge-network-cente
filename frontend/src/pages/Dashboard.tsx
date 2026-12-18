import { useEffect, useState } from "react";
import { Activity, Cpu, Gauge, RadioTower, ShieldAlert, Zap } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from "recharts";
import { api } from "../services/api";

export default function Dashboard(){
 const [summary,setSummary]=useState<any>({});
 const [analytics,setAnalytics]=useState<any>({traffic:[],latency_by_node:[]});
 async function load(){ const [a,b]=await Promise.all([api.get("/api/dashboard/summary"),api.get("/api/dashboard/analytics")]);setSummary(a.data);setAnalytics(b.data);}
 useEffect(()=>{load();const id=setInterval(load,5000);return()=>clearInterval(id)},[]);
 const cards=[
  ["Total nodes",summary.total_nodes,RadioTower],["Online nodes",summary.online_nodes,Activity],
  ["Avg latency",`${summary.average_latency||0} ms`,Gauge],["Processed tasks",summary.processed_tasks,Zap],
  ["Throughput",`${summary.network_throughput||0} Mbps`,Cpu],["Security alerts",summary.active_alerts,ShieldAlert]
 ];
 return <>
 <div className="page-title"><div><h1>Operations Dashboard</h1><p>Real-time simulated mobile edge network</p></div><button className="secondary" onClick={load}>Refresh</button></div>
 <div className="stats">{cards.map(([label,value,Icon]:any)=><div className="stat card" key={label}><div className="stat-icon"><Icon size={20}/></div><div><span>{label}</span><strong>{value}</strong></div></div>)}</div>
 <div className="grid two">
  <section className="card chart-card"><h2>Network throughput</h2><ResponsiveContainer width="100%" height={260}>
   <AreaChart data={analytics.traffic}><defs><linearGradient id="cyan" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0ea5e9" stopOpacity={.35}/><stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/></linearGradient></defs>
   <CartesianGrid strokeDasharray="3 3" stroke="#e7eef5"/><XAxis dataKey="time" hide/><YAxis/><Tooltip/><Area type="monotone" dataKey="incoming" stroke="#2563eb" fill="url(#cyan)"/><Area type="monotone" dataKey="outgoing" stroke="#06b6d4" fill="none"/></AreaChart></ResponsiveContainer></section>
  <section className="card chart-card"><h2>Latency by edge node</h2><ResponsiveContainer width="100%" height={260}><BarChart data={analytics.latency_by_node}><CartesianGrid strokeDasharray="3 3" stroke="#e7eef5"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="latency" fill="#2563eb" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></section>
 </div>
 </>;
}
