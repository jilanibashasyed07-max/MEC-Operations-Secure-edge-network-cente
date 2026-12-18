import { useEffect, useState } from "react";
import { api } from "../services/api";
import { BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer,CartesianGrid } from "recharts";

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
 <div className="page-title"><div><h1>Performance Benchmarking</h1><p>Fair deterministic comparison of allocation strategies</p></div></div>
 <div className="card node-form"><input value={config.name} onChange={e=>setConfig({...config,name:e.target.value})}/><input type="number" value={config.task_count} onChange={e=>setConfig({...config,task_count:+e.target.value})}/><input type="number" value={config.node_count} onChange={e=>setConfig({...config,node_count:+e.target.value})}/><input type="number" value={config.seed} onChange={e=>setConfig({...config,seed:+e.target.value})}/><button className="primary" onClick={run}>Run benchmark</button></div>
 {strategies&&<>
  <div className="stats">{Object.entries(strategies).map(([name,v]:any)=><div className="stat card" key={name}><div><span>{name.replace("_"," ")}</span><strong>{v.allocation_success_rate}% success</strong><small>{v.average_allocation_latency_ms} ms average</small></div></div>)}</div>
  <div className="grid two"><section className="card chart-card"><h2>Average allocation latency</h2><ResponsiveContainer width="100%" height={260}><BarChart data={chart}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="latency" fill="#2563eb"/></BarChart></ResponsiveContainer></section>
  <section className="card chart-card"><h2>Allocation success rate</h2><ResponsiveContainer width="100%" height={260}><BarChart data={chart}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="success" fill="#06b6d4"/></BarChart></ResponsiveContainer></section></div>
  <div className="table card" style={{marginTop:"16px"}}><table><thead><tr><th>Strategy</th><th>Success</th><th>Waiting</th><th>Avg latency</th><th>CPU</th><th>Memory</th><th>Completion</th></tr></thead><tbody>{Object.entries(strategies).map(([name,v]:any)=><tr key={name}><td><strong>{name}</strong></td><td>{v.successful_allocations}</td><td>{v.waiting_tasks}</td><td>{v.average_allocation_latency_ms} ms</td><td>{v.average_cpu_utilization}%</td><td>{v.average_memory_utilization}%</td><td>{v.task_completion_rate}%</td></tr>)}</tbody></table></div>
 </>}
 {history.length>0&&<div className="table card" style={{marginTop:"16px"}}><h2 style={{padding:"14px"}}>Experiment history</h2><table><thead><tr><th>Name</th><th>Seed</th><th>Tasks</th><th>Nodes</th></tr></thead><tbody>{history.map(h=><tr key={h.id}><td>{h.name}</td><td>{h.seed}</td><td>{h.workload.task_count}</td><td>{h.workload.node_count}</td></tr>)}</tbody></table></div>}
 </>
}
