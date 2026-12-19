import { useEffect,useState } from "react";
import { Activity, Cpu, Gauge, RadioTower, MemoryStick, PackageCheck, TriangleAlert, Network } from "lucide-react";
import { ScatterChart,Scatter,XAxis,YAxis,ZAxis,Tooltip,ResponsiveContainer,RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,Legend,CartesianGrid } from "recharts";
import { getFresh } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { ChartCard, EmptyState, MetricCard, PageHeader, Heatmap, RadialGauge } from "../components/DesignSystem";

export default function Monitoring(){
 const [metric,setMetric]=useState<any>({});
 const [history,setHistory]=useState<any[]>([]);
 const [nodes,setNodes]=useState<any[]>([]);
 const [initialLoading,setInitialLoading]=useState(true);
 const [error,setError]=useState("");
 async function load(signal:AbortSignal){
  try{
   const [m,h,n]=await Promise.all([getFresh("/api/monitoring/metrics",{signal}),getFresh("/api/monitoring/history",{signal}),getFresh("/api/nodes",{signal})]);
   if(signal.aborted)return;
   setMetric(m.data);setHistory(h.data);setNodes(n.data);setError("");
  }catch(reason){if(!signal.aborted)setError(apiErrorMessage(reason,"Could not load network telemetry."))}
  finally{if(!signal.aborted)setInitialLoading(false)}
 }
 useEffect(()=>{
  let disposed=false;let timer=0;let controller:AbortController|undefined;
  const poll=async()=>{controller=new AbortController();await load(controller.signal);if(!disposed)timer=window.setTimeout(poll,5000)};
  void poll();
  return()=>{disposed=true;window.clearTimeout(timer);controller?.abort()};
 },[]);
 const utilization=nodes.map(n=>({name:n.name,cpu:Number(n.cpu_utilization)||0,memory:Number(n.memory_utilization)||0}));
 const recentHistory=history.slice(-12);
 const sampleLabels=recentHistory.map((sample,index)=>sample.created_at?new Date(sample.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):`#${index+1}`);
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
 {error&&<div className="alert error" role="alert">{error}</div>}
 {initialLoading&&<div className="card settings-card" role="status">Loading network telemetry...</div>}
 <div className="metric-grid">{metrics.map(m=><MetricCard key={m.label} icon={m.icon} label={m.label} value={m.value} tone={m.tone}/>)}</div>
 {history.length===0?<EmptyState title="No telemetry history" description="Simulated metrics will appear after the network simulator records a sample."/>:
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Latency versus active connections" subtitle="Scatter distribution">
   <ResponsiveContainer width="100%" height={250}>
    <ScatterChart margin={{top:8,right:12,bottom:22,left:16}}><CartesianGrid strokeDasharray="3 3"/><XAxis type="number" dataKey="average_latency" name="Latency" unit=" ms" label={{value:"Latency (ms)",position:"insideBottom",offset:-14}}/><YAxis type="number" dataKey="active_connections" name="Connections" label={{value:"Active connections",angle:-90,position:"insideLeft"}}/><ZAxis type="number" dataKey="bandwidth_usage" range={[80,260]} name="Bandwidth" unit="%"/>
     <Tooltip cursor={{stroke:"#B298E7",strokeDasharray:"3 3"}}/><Scatter name="Simulated samples" data={history} fill="#B298E7"/>
    </ScatterChart>
   </ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Bandwidth utilization" subtitle="Recorded usage as a percentage">
   {metric.bandwidth_usage==null?<EmptyState title="No bandwidth data" description="Usage will appear when network telemetry is available."/>:
    <RadialGauge label="Bandwidth usage" value={Number(metric.bandwidth_usage)||0}/>}
  </ChartCard>
 </div>}
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Node resource radar" subtitle="CPU and memory profile">
   {utilization.length===0?<EmptyState title="No node data" description="Resource profiles will appear when edge nodes are available."/>:
   <ResponsiveContainer width="100%" height={260}>
    <RadarChart data={utilization.map(n=>({name:n.name,cpu:n.cpu,memory:n.memory}))}>
     <PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis domain={[0,100]} tickFormatter={value=>`${value}%`}/>
     <Radar name="CPU" dataKey="cpu" stroke="#B298E7" fill="#B298E7" fillOpacity={.35}/>
     <Radar name="Memory" dataKey="memory" stroke="#B8E3E9" fill="#B8E3E9" fillOpacity={.35}/>
     <Tooltip formatter={value=>[`${Number(value).toFixed(1)}%`]}/><Legend/>
    </RadarChart>
   </ResponsiveContainer>}
  </ChartCard>
  <ChartCard title="Resource and latency bubble map" subtitle="Bubble size represents bandwidth">
   {nodes.length===0?<EmptyState title="No node data" description="The bubble plot will appear when edge nodes report telemetry."/>:
   <ResponsiveContainer width="100%" height={260}>
    <ScatterChart margin={{top:8,right:12,bottom:22,left:16}}><CartesianGrid strokeDasharray="3 3"/><XAxis type="number" dataKey="cpu" name="CPU" unit="%" label={{value:"CPU utilization (%)",position:"insideBottom",offset:-14}}/><YAxis type="number" dataKey="memory" name="Memory" unit="%" label={{value:"Memory utilization (%)",angle:-90,position:"insideLeft"}}/><ZAxis type="number" range={[120,420]} dataKey="bandwidth" name="Bandwidth" unit=" Mbps"/>
     <Tooltip/><Scatter name="Edge nodes" data={nodes.map(n=>({name:n.name,cpu:n.cpu_utilization,memory:n.memory_utilization,bandwidth:n.bandwidth_mbps}))} fill="#B298E7"/>
    </ScatterChart>
   </ResponsiveContainer>}
  </ChartCard>
 </div>
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Network activity heatmap" subtitle="Recent recorded telemetry samples">
   <Heatmap rows={[
    {label:"Incoming",unit:" Mbps",values:recentHistory.map(h=>Math.round(h.incoming_traffic||0))},
    {label:"Outgoing",unit:" Mbps",values:recentHistory.map(h=>Math.round(h.outgoing_traffic||0))},
    {label:"Bandwidth",unit:"%",values:recentHistory.map(h=>Math.round(h.bandwidth_usage||0))},
   ]} columns={sampleLabels}/>
  </ChartCard>
  <ChartCard title="Latency versus resource scatter" subtitle="Node workload distribution">
   {nodes.length===0?<EmptyState title="No node data" description="The scatter plot will appear when edge nodes report telemetry."/>:
   <ResponsiveContainer width="100%" height={260}>
    <ScatterChart margin={{top:8,right:12,bottom:22,left:16}}><CartesianGrid strokeDasharray="3 3"/><XAxis type="number" dataKey="latency" name="Latency" unit=" ms" label={{value:"Latency (ms)",position:"insideBottom",offset:-14}}/><YAxis type="number" dataKey="cpu" name="CPU" unit="%" label={{value:"CPU utilization (%)",angle:-90,position:"insideLeft"}}/><ZAxis type="number" dataKey="memory" range={[80,320]} name="Memory" unit="%"/>
     <Tooltip/><Scatter name="Edge nodes" data={nodes.map(n=>({name:n.name,latency:n.latency_ms,cpu:n.cpu_utilization,memory:n.memory_utilization}))} fill="#B8E3E9"/>
    </ScatterChart>
   </ResponsiveContainer>}
  </ChartCard>
 </div>
 </>;
}
