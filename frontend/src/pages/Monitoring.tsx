import { useEffect,useState } from "react";
import { Activity, Cpu, Gauge, RadioTower, MemoryStick, PackageCheck, TriangleAlert, Network } from "lucide-react";
import { AreaChart,Area,LineChart,Line,XAxis,YAxis,CartesianGrid,Tooltip,ResponsiveContainer,BarChart,Bar } from "recharts";
import { api } from "../services/api";
import { ChartCard, EmptyState, MetricCard, PageHeader } from "../components/DesignSystem";

export default function Monitoring(){
 const [metric,setMetric]=useState<any>({});
 const [history,setHistory]=useState<any[]>([]);
 const [nodes,setNodes]=useState<any[]>([]);
 async function load(){
  const [m,h,n]=await Promise.all([api.get("/api/monitoring/metrics"),api.get("/api/monitoring/history"),api.get("/api/nodes")]);
  setMetric(m.data);setHistory(h.data);setNodes(n.data);
 }
 useEffect(()=>{load();const id=setInterval(load,5000);return()=>clearInterval(id)},[]);
 const utilization=nodes.map(n=>({name:n.name,cpu:n.cpu_utilization,memory:n.memory_utilization}));
 const metrics=[
  {icon:RadioTower,label:"Incoming traffic",value:`${metric.incoming_traffic||0} Mbps`,tone:"blue" as const},
  {icon:Network,label:"Outgoing traffic",value:`${metric.outgoing_traffic||0} Mbps`,tone:"blue" as const},
  {icon:PackageCheck,label:"Packets processed",value:Number(metric.packets_processed||0).toLocaleString(),tone:"green" as const},
  {icon:Gauge,label:"Average latency",value:`${metric.average_latency||0} ms`,tone:"amber" as const},
  {icon:RadioTower,label:"Bandwidth usage",value:`${metric.bandwidth_usage||0}%`,tone:"blue" as const},
  {icon:TriangleAlert,label:"Packet loss",value:`${metric.packet_loss||0}%`,tone:"red" as const},
  {icon:Activity,label:"Active connections",value:metric.active_connections||0,tone:"green" as const},
  {icon:TriangleAlert,label:"Network errors",value:metric.network_errors||0,tone:"red" as const},
 ];
 return <>
 <PageHeader title="Network Monitoring" description="Simulated traffic and telemetry across the edge network"/>
 <div className="metric-grid">{metrics.map(m=><MetricCard key={m.label} icon={m.icon} label={m.label} value={m.value} tone={m.tone}/>)}</div>
 {history.length===0?<EmptyState title="No telemetry history" description="Simulated metrics will appear after the network simulator records a sample."/>:
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Latency over time" subtitle="Milliseconds" className="wide"><ResponsiveContainer width="100%" height={280}>
   <LineChart data={history}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="created_at" hide/><YAxis unit=" ms"/><Tooltip/><Line type="monotone" dataKey="average_latency" name="Latency" stroke="#2563eb" strokeWidth={3} dot={false}/></LineChart></ResponsiveContainer></ChartCard>
  <ChartCard title="Bandwidth utilization" subtitle="Percent" className="wide"><ResponsiveContainer width="100%" height={280}>
   <AreaChart data={history}><defs><linearGradient id="bandwidthFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#06b6d4" stopOpacity={.28}/><stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="created_at" hide/><YAxis unit="%"/><Tooltip/><Area type="monotone" dataKey="bandwidth_usage" name="Bandwidth" stroke="#0891b2" fill="url(#bandwidthFill)"/></AreaChart></ResponsiveContainer></ChartCard>
 </div>}
 <div className="chart-grid chart-grid-2">
  <ChartCard title="CPU utilization by node" subtitle="Percent"><ResponsiveContainer width="100%" height={260}><BarChart data={utilization}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name"/><YAxis unit="%"/><Tooltip/><Bar dataKey="cpu" name="CPU" fill="#2563eb" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></ChartCard>
  <ChartCard title="Memory utilization by node" subtitle="Percent"><ResponsiveContainer width="100%" height={260}><BarChart data={utilization}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name"/><YAxis unit="%"/><Tooltip/><Bar dataKey="memory" name="Memory" fill="#0891b2" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></ChartCard>
 </div>
 </>;
}
