import { useEffect,useState } from "react";
import { api } from "../services/api";
import { LineChart,Line,XAxis,YAxis,CartesianGrid,Tooltip,ResponsiveContainer } from "recharts";

export default function Monitoring(){
 const [metric,setMetric]=useState<any>({});const [history,setHistory]=useState<any[]>([]);
 async function load(){const [m,h]=await Promise.all([api.get("/api/monitoring/metrics"),api.get("/api/monitoring/history")]);setMetric(m.data);setHistory(h.data)}
 useEffect(()=>{load();const id=setInterval(load,5000);return()=>clearInterval(id)},[]);
 const items=[["Incoming",metric.incoming_traffic,"Mbps"],["Outgoing",metric.outgoing_traffic,"Mbps"],["Packets",metric.packets_processed,"packets"],["Latency",metric.average_latency,"ms"],["Packet loss",metric.packet_loss,"%"],["Bandwidth",metric.bandwidth_usage,"%"],["Connections",metric.active_connections,"active"],["Errors",metric.network_errors,"events"]];
 return <><div className="page-title"><div><h1>Network Monitoring</h1><p>Simulated traffic and telemetry</p></div></div>
 <div className="stats small">{items.map(([a,b,c])=><div className="stat card" key={a as string}><div><span>{a}</span><strong>{b} <small>{c}</small></strong></div></div>)}</div>
 <section className="card chart-card"><h2>Latency history</h2><ResponsiveContainer width="100%" height={300}><LineChart data={history}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="created_at" hide/><YAxis/><Tooltip/><Line type="monotone" dataKey="average_latency" stroke="#2563eb" strokeWidth={3}/></LineChart></ResponsiveContainer></section></>;
}
