import { useEffect, useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,Tooltip,ResponsiveContainer,ScatterChart,Scatter,XAxis,YAxis,ZAxis,Treemap,Legend,CartesianGrid } from "recharts";
import { ChartBar } from "lucide-react";
import { ChartCard, PageHeader, RadialGauge, GaugeScale, SUCCESS_BANDS } from "../components/DesignSystem";

export default function PerformanceBenchmark(){
 const [config,setConfig]=useState({name:"Deterministic allocation benchmark",task_count:50,node_count:5,seed:42});
 const [experiment,setExperiment]=useState<any>(null);
 const [history,setHistory]=useState<any[]>([]);
 const [loading,setLoading]=useState(true);const [running,setRunning]=useState(false);
 const [error,setError]=useState("");const [message,setMessage]=useState("");
 async function load(){try{const {data}=await api.get("/api/benchmark/results");setHistory(data);setError("")}catch(reason){setError(apiErrorMessage(reason,"Could not load benchmark history."))}finally{setLoading(false)}}
 useEffect(()=>{load()},[]);
 async function run(){
  if(running)return;
  setRunning(true);setError("");setMessage("");
  try{
   const {data}=await api.post("/api/benchmark/run",config);setExperiment(data);setMessage(`Benchmark #${data.id} completed and saved.`);
   try{await load()}catch(reason){setError(`Benchmark completed, but history could not refresh: ${apiErrorMessage(reason,"refresh failed.")}`)}
  }catch(reason){setError(apiErrorMessage(reason,"Benchmark failed."))}
  finally{setRunning(false)}
 }
 const strategies=experiment?.results?.strategies;
 const chart=strategies?Object.entries(strategies).map(([name,v]:any)=>({name,latency:v.average_allocation_latency_ms,success:v.allocation_success_rate,failed:v.waiting_tasks+v.failed_allocations})):[];
 return <>
 <PageHeader title="Performance Benchmarking" description="Fair deterministic comparison of allocation strategies" actions={<span className="page-status"><ChartBar size={16}/> Reproducible experiments</span>}/>
 {error&&<div className="alert error" role="alert">{error}</div>}{message&&<div className="alert success" role="status">{message}</div>}
 <form className="card form-grid" onSubmit={(event)=>{event.preventDefault();run()}}>
  <label>Experiment name<input value={config.name} maxLength={150} required onChange={e=>setConfig({...config,name:e.target.value})}/></label>
  <label>Task count<input type="number" min="1" max="1000" value={config.task_count} onChange={e=>setConfig({...config,task_count:+e.target.value})}/></label>
  <label>Node count<input type="number" min="1" max="50" value={config.node_count} onChange={e=>setConfig({...config,node_count:+e.target.value})}/></label>
  <label>Random seed<input type="number" min="0" max="2147483647" value={config.seed} onChange={e=>setConfig({...config,seed:+e.target.value})}/></label>
  <div className="form-actions"><button className="primary" type="submit" disabled={running}>{running?"Running...":"Run benchmark"}</button></div>
 </form>
 {strategies&&<>
  <div className="stats">{Object.entries(strategies).map(([name,v]:any)=><div className="stat card" key={name}><div><span>{name.replace("_"," ")}</span><strong>{v.allocation_success_rate}% success</strong><small>{v.average_allocation_latency_ms} ms average</small></div></div>)}</div>
  <div className="chart-grid chart-grid-2">
   <ChartCard title="Strategy performance radar" subtitle="Allocation success and resource utilization percentages">
    <ResponsiveContainer width="100%" height={240}><RadarChart data={Object.entries(strategies).map(([name,v]:any)=>({name,success:v.allocation_success_rate,cpu:v.average_cpu_utilization,memory:v.average_memory_utilization}))}>
     <PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis domain={[0,100]} tickFormatter={value=>`${value}%`}/><Tooltip formatter={value=>[`${Number(value).toFixed(1)}%`]}/>
     <Radar name="Success" dataKey="success" stroke="#B298E7" fill="#B298E7" fillOpacity={.32}/>
     <Radar name="CPU utilization" dataKey="cpu" stroke="#B8E3E9" fill="#B8E3E9" fillOpacity={.35}/>
     <Radar name="Memory utilization" dataKey="memory" stroke="#F5B8D5" fill="#F5B8D5" fillOpacity={.18}/><Legend/>
    </RadarChart></ResponsiveContainer>
   </ChartCard>
   <ChartCard title="Success-rate gauges" subtitle="Strategy outcomes">
    <div className="gauge-grid">{Object.entries(strategies).map(([name,v]:any)=>
     <RadialGauge key={name} label={name.replace(/_/g," ")} value={Number(v.allocation_success_rate)||0} bands={SUCCESS_BANDS} showScale={false}/>)}</div>
    <GaugeScale bands={SUCCESS_BANDS}/>
   </ChartCard>
  </div>
   <div className="chart-grid chart-grid-2">
    <ChartCard title="Grouped strategy comparison" subtitle="Latency and success rate">
     <ResponsiveContainer width="100%" height={250}>
      <ScatterChart margin={{top:8,right:12,bottom:22,left:16}}><CartesianGrid strokeDasharray="3 3"/><XAxis type="number" dataKey="latency" name="Latency" unit=" ms" label={{value:"Average allocation latency (ms)",position:"insideBottom",offset:-14}}/><YAxis type="number" dataKey="success" name="Success" unit="%" label={{value:"Allocation success (%)",angle:-90,position:"insideLeft"}}/><ZAxis type="number" range={[100,500]} dataKey="failed" name="Waiting/failed tasks" unit=" tasks"/>
       <Tooltip/><Scatter name="Strategies" data={chart} fill="#B298E7"/>
      </ScatterChart>
     </ResponsiveContainer>
    </ChartCard>
    <ChartCard title="Node load distribution" subtitle="Tasks assigned by strategy">
     <ResponsiveContainer width="100%" height={250}>
      <Treemap data={Object.entries(strategies).flatMap(([name,v]:any)=>Object.entries((v as any).node_load_distribution||{}).map(([nodeId,value]:any)=>({name:`${name} · Node ${nodeId}`,size:Number(value)})))}
       dataKey="size" stroke="#FFFFFF"><Tooltip formatter={value=>[`${Number(value)} tasks`,"Allocated tasks"]}/></Treemap>
     </ResponsiveContainer>
    </ChartCard>
   </div>
  <div className="table card" style={{marginTop:"16px"}}><table><thead><tr><th>Strategy</th><th>Success</th><th>Waiting</th><th>Avg latency</th><th>CPU</th><th>Memory</th><th>Completion</th></tr></thead><tbody>{Object.entries(strategies).map(([name,v]:any)=><tr key={name}><td><strong>{name}</strong></td><td>{v.successful_allocations}</td><td>{v.waiting_tasks}</td><td>{v.average_allocation_latency_ms} ms</td><td>{v.average_cpu_utilization}%</td><td>{v.average_memory_utilization}%</td><td>{v.task_completion_rate}%</td></tr>)}</tbody></table></div>
 </>}
 {loading?<div className="card settings-card" role="status">Loading benchmark history...</div>:history.length>0&&<div className="table card" style={{marginTop:"16px"}}><h2 style={{padding:"14px"}}>Experiment history</h2><table><thead><tr><th>Name</th><th>Seed</th><th>Tasks</th><th>Nodes</th></tr></thead><tbody>{history.map(h=><tr key={h.id}><td>{h.name}</td><td>{h.seed}</td><td>{h.workload.task_count}</td><td>{h.workload.node_count}</td></tr>)}</tbody></table></div>}
 </>
}
