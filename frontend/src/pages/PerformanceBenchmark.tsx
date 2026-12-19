import { useEffect, useState } from "react";
import { api } from "../services/api";
import { RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,RadialBarChart,RadialBar,Tooltip,ResponsiveContainer,ScatterChart,Scatter,XAxis,YAxis,ZAxis,Treemap } from "recharts";
import { ChartBar } from "lucide-react";
import { ChartCard, EmptyState, PageHeader } from "../components/DesignSystem";

export default function PerformanceBenchmark(){
 const [config,setConfig]=useState({name:"Deterministic allocation benchmark",task_count:50,node_count:5,seed:42});
 const [experiment,setExperiment]=useState<any>(null);
 const [history,setHistory]=useState<any[]>([]);
 async function load(){const {data}=await api.get("/api/benchmark/results");setHistory(data)}
 useEffect(()=>{load()},[]);
 async function run(){const {data}=await api.post("/api/benchmark/run",config);setExperiment(data);load()}
 const strategies=experiment?.results?.strategies;
 const chart=strategies?Object.entries(strategies).map(([name,v]:any)=>({name,latency:v.average_allocation_latency_ms,success:v.allocation_success_rate,failed:v.waiting_tasks+v.failed_allocations})):[];
 return <>
 <PageHeader title="Performance Benchmarking" description="Fair deterministic comparison of allocation strategies" actions={<span className="page-status"><ChartBar size={16}/> Reproducible experiments</span>}/>
 <div className="card node-form"><input value={config.name} onChange={e=>setConfig({...config,name:e.target.value})}/><input type="number" value={config.task_count} onChange={e=>setConfig({...config,task_count:+e.target.value})}/><input type="number" value={config.node_count} onChange={e=>setConfig({...config,node_count:+e.target.value})}/><input type="number" value={config.seed} onChange={e=>setConfig({...config,seed:+e.target.value})}/><button className="primary" onClick={run}>Run benchmark</button></div>
 {strategies&&<>
  <div className="stats">{Object.entries(strategies).map(([name,v]:any)=><div className="stat card" key={name}><div><span>{name.replace("_"," ")}</span><strong>{v.allocation_success_rate}% success</strong><small>{v.average_allocation_latency_ms} ms average</small></div></div>)}</div>
  <div className="chart-grid chart-grid-2">
   <ChartCard title="Strategy performance radar" subtitle="Allocation success and resource utilization percentages">
    <ResponsiveContainer width="100%" height={260}><RadarChart data={Object.entries(strategies).map(([name,v]:any)=>({name,success:v.allocation_success_rate,cpu:v.average_cpu_utilization,memory:v.average_memory_utilization}))}>
     <PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis domain={[0,100]}/><Tooltip/>
     <Radar name="Success" dataKey="success" stroke="#B298E7" fill="#B298E7" fillOpacity={.32}/>
     <Radar name="CPU utilization" dataKey="cpu" stroke="#B8E3E9" fill="#B8E3E9" fillOpacity={.35}/>
     <Radar name="Memory utilization" dataKey="memory" stroke="#F5B8D5" fill="#F5B8D5" fillOpacity={.18}/>
    </RadarChart></ResponsiveContainer>
   </ChartCard>
   <ChartCard title="Success-rate gauges" subtitle="Strategy outcomes">
    <div className="gauge-grid">{Object.entries(strategies).map(([name,v]:any)=>
     <ResponsiveContainer key={name} width={`${100/Object.keys(strategies).length}%`} height={220}>
      <RadialBarChart cx="50%" cy="55%" innerRadius="65%" outerRadius="100%" data={[{name,value:v.allocation_success_rate,fill:"#B298E7"}]} startAngle={210} endAngle={-30}><RadialBar dataKey="value" background={{fill:"#F5F0FA"}}/><Tooltip/></RadialBarChart>
     </ResponsiveContainer>)}</div>
   </ChartCard>
  </div>
   <div className="chart-grid chart-grid-2">
    <ChartCard title="Grouped strategy comparison" subtitle="Latency and success rate">
     <ResponsiveContainer width="100%" height={280}>
      <ScatterChart><XAxis type="number" dataKey="latency" name="Latency" unit=" ms"/><YAxis type="number" dataKey="success" name="Success" unit="%"/><ZAxis type="number" range={[100,500]} dataKey="failed" name="Waiting/Failed"/>
       <Tooltip/><Scatter name="Strategies" data={chart} fill="#B298E7"/>
      </ScatterChart>
     </ResponsiveContainer>
    </ChartCard>
    <ChartCard title="Node load distribution" subtitle="Tasks assigned by strategy">
     <ResponsiveContainer width="100%" height={280}>
      <Treemap data={Object.entries(strategies).flatMap(([name,v]:any)=>Object.entries((v as any).node_load_distribution||{}).map(([nodeId,value]:any)=>({name:`${name} · Node ${nodeId}`,size:Number(value)})))}
       dataKey="size" stroke="#FFFFFF"><Tooltip/></Treemap>
     </ResponsiveContainer>
    </ChartCard>
   </div>
  <div className="table card" style={{marginTop:"16px"}}><table><thead><tr><th>Strategy</th><th>Success</th><th>Waiting</th><th>Avg latency</th><th>CPU</th><th>Memory</th><th>Completion</th></tr></thead><tbody>{Object.entries(strategies).map(([name,v]:any)=><tr key={name}><td><strong>{name}</strong></td><td>{v.successful_allocations}</td><td>{v.waiting_tasks}</td><td>{v.average_allocation_latency_ms} ms</td><td>{v.average_cpu_utilization}%</td><td>{v.average_memory_utilization}%</td><td>{v.task_completion_rate}%</td></tr>)}</tbody></table></div>
 </>}
 {history.length>0&&<div className="table card" style={{marginTop:"16px"}}><h2 style={{padding:"14px"}}>Experiment history</h2><table><thead><tr><th>Name</th><th>Seed</th><th>Tasks</th><th>Nodes</th></tr></thead><tbody>{history.map(h=><tr key={h.id}><td>{h.name}</td><td>{h.seed}</td><td>{h.workload.task_count}</td><td>{h.workload.node_count}</td></tr>)}</tbody></table></div>}
 </>
}
