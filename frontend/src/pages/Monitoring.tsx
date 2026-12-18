import { useEffect,useState } from "react";
import { Activity, Cpu, Gauge, RadioTower, MemoryStick, PackageCheck, TriangleAlert, Network } from "lucide-react";
import { ScatterChart,Scatter,XAxis,YAxis,ZAxis,Tooltip,ResponsiveContainer,RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,RadialBarChart,RadialBar } from "recharts";
import { api } from "../services/api";
import { ChartCard, EmptyState, MetricCard, PageHeader, Heatmap } from "../components/DesignSystem";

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
  <ChartCard title="Latency versus active connections" subtitle="Scatter distribution">
   <ResponsiveContainer width="100%" height={280}>
    <ScatterChart><XAxis type="number" dataKey="average_latency" name="Latency" unit=" ms"/><YAxis type="number" dataKey="active_connections" name="Connections"/><ZAxis type="number" dataKey="bandwidth_usage" range={[80,260]} name="Bandwidth"/>
     <Tooltip cursor={{stroke:"#B298E7",strokeDasharray:"3 3"}}/><Scatter name="Simulated samples" data={history} fill="#B298E7"/>
    </ScatterChart>
   </ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Network health gauges" subtitle="Current simulated usage">
   <div className="gauge-grid">
    {[{name:"Bandwidth",value:metric.bandwidth_usage||0},{name:"Packet loss",value:Math.min(100,(metric.packet_loss||0)*10)},{name:"Health",value:Math.max(0,100-(metric.average_latency||0))}].map(g=>
     <ResponsiveContainer key={g.name} width="33%" height={220}>
      <RadialBarChart cx="50%" cy="55%" innerRadius="65%" outerRadius="100%" data={[{name:g.name,value:g.value,fill:g.name==="Packet loss"?"#F5B8D5":"#B298E7"}]} startAngle={210} endAngle={-30}>
       <RadialBar dataKey="value" background={{fill:"#F0E8C7"}}/><Tooltip/>
      </RadialBarChart>
     </ResponsiveContainer>)}
   </div>
  </ChartCard>
 </div>}
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Node resource radar" subtitle="CPU and memory profile">
   <ResponsiveContainer width="100%" height={260}>
    <RadarChart data={utilization.map(n=>({name:n.name,cpu:n.cpu,memory:n.memory}))}>
     <PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis domain={[0,100]}/>
     <Radar name="CPU" dataKey="cpu" stroke="#B298E7" fill="#B298E7" fillOpacity={.35}/>
     <Radar name="Memory" dataKey="memory" stroke="#F5B8D5" fill="#F5B8D5" fillOpacity={.18}/><Tooltip/>
    </RadarChart>
   </ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Resource and latency bubble map" subtitle="Bubble size represents bandwidth">
   <ResponsiveContainer width="100%" height={260}>
    <ScatterChart><XAxis type="number" dataKey="cpu" name="CPU" unit="%"/><YAxis type="number" dataKey="memory" name="Memory" unit="%"/><ZAxis type="number" range={[120,420]} dataKey="bandwidth" name="Bandwidth"/>
     <Tooltip/><Scatter name="Edge nodes" data={nodes.map(n=>({name:n.name,cpu:n.cpu_utilization,memory:n.memory_utilization,bandwidth:n.bandwidth_mbps}))} fill="#B298E7"/>
    </ScatterChart>
   </ResponsiveContainer>
  </ChartCard>
 </div>
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Network activity heatmap" subtitle="Simulated recent utilization">
   <Heatmap rows={[
    {label:"Incoming",values:history.slice(-12).map(h=>Math.min(100,Math.round(h.incoming_traffic/60)))},
    {label:"Outgoing",values:history.slice(-12).map(h=>Math.min(100,Math.round(h.outgoing_traffic/60)))},
    {label:"Bandwidth",values:history.slice(-12).map(h=>Math.round(h.bandwidth_usage||0))},
   ]}/>
  </ChartCard>
  <ChartCard title="Latency versus resource scatter" subtitle="Node workload distribution">
   <ResponsiveContainer width="100%" height={260}>
    <ScatterChart><XAxis type="number" dataKey="latency" name="Latency" unit=" ms"/><YAxis type="number" dataKey="cpu" name="CPU" unit="%"/><ZAxis type="number" dataKey="memory" range={[80,320]} name="Memory"/>
     <Tooltip/><Scatter name="Edge nodes" data={nodes.map(n=>({name:n.name,latency:n.latency_ms,cpu:n.cpu_utilization,memory:n.memory_utilization}))} fill="#F5B8D5"/>
    </ScatterChart>
   </ResponsiveContainer>
  </ChartCard>
 </div>
 </>;
}
