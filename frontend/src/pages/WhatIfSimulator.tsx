import { useState } from "react";
import { api } from "../services/api";
import { BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer,CartesianGrid } from "recharts";

export default function WhatIfSimulator(){
 const [running,setRunning]=useState(false);
 const [experiment,setExperiment]=useState<any>(null);
 const [config,setConfig]=useState({name:"Network stress test",scenario:"network_congestion",node_count:3,task_count:20,cpu_utilization:50,memory_utilization:50,network_latency_ms:20,bandwidth_mbps:1000,traffic_intensity:1,simulation_duration:30,failed_node_ids:[],add_node:false});
 async function start(){
  setRunning(true);
  try{const {data}=await api.post("/api/simulator/start",config);setExperiment(data);}finally{setRunning(false);}
 }
 async function pause(){if(!experiment)return;await api.post(`/api/simulator/${experiment.id}/pause`);setExperiment({...experiment,status:"PAUSED"})}
 async function reset(){if(!experiment)return;const {data}=await api.post(`/api/simulator/${experiment.id}/reset`);setExperiment(data)}
 const r=experiment?.results;
 const chart=r?[{name:"Allocated",value:r.allocated_tasks},{name:"Waiting",value:r.waiting_tasks},{name:"Failed",value:r.failed_allocations}]:[];
 return <>
 <div className="page-title"><div><h1>What-If Network Simulator</h1><p>Isolated scenario testing; live records are never modified</p></div></div>
 <div className="card node-form">
  <input value={config.name} onChange={e=>setConfig({...config,name:e.target.value})}/>
  <select value={config.scenario} onChange={e=>setConfig({...config,scenario:e.target.value})}>
   <option value="node_failure">Node failure</option><option value="high_cpu">High CPU</option><option value="memory_overload">Memory overload</option><option value="network_congestion">Network congestion</option><option value="increased_traffic">Increased traffic</option><option value="add_node">Add edge node</option><option value="multiple_failures">Multiple failures</option>
  </select>
  <input type="number" value={config.node_count} onChange={e=>setConfig({...config,node_count:+e.target.value})}/>
  <input type="number" value={config.task_count} onChange={e=>setConfig({...config,task_count:+e.target.value})}/>
  <input type="number" value={config.cpu_utilization} onChange={e=>setConfig({...config,cpu_utilization:+e.target.value})}/>
  <input type="number" value={config.memory_utilization} onChange={e=>setConfig({...config,memory_utilization:+e.target.value})}/>
  <input type="number" value={config.network_latency_ms} onChange={e=>setConfig({...config,network_latency_ms:+e.target.value})}/>
  <input type="number" value={config.bandwidth_mbps} onChange={e=>setConfig({...config,bandwidth_mbps:+e.target.value})}/>
  <input type="number" value={config.traffic_intensity} onChange={e=>setConfig({...config,traffic_intensity:+e.target.value})}/>
  <button className="primary" onClick={start} disabled={running}>{running?"Running...":"Start simulation"}</button>
  <button className="secondary" onClick={pause}>Pause</button><button className="secondary" onClick={reset}>Reset</button>
 </div>
 {r&&<><div className="stats">
  {[["Allocated",r.allocated_tasks],["Waiting",r.waiting_tasks],["Failed",r.failed_allocations],["Average latency",`${r.average_latency} ms`],["CPU",`${r.average_cpu}%`],["Memory",`${r.average_memory}%`]].map(([l,v])=><div className="stat card" key={l as string}><div><span>{l}</span><strong>{v}</strong></div></div>)}
 </div> <section className="card chart-card"><h2>Before versus after task outcomes</h2><ResponsiveContainer width="100%" height={280}><BarChart data={chart}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="value" fill="#D4AF37"/></BarChart></ResponsiveContainer></section>
 <section className="card chart-card"><h2>Network conditions</h2><p>Initial: {r.initial.node_count} nodes, {r.initial.cpu_utilization}% CPU, {r.initial.latency_ms} ms latency</p><p>Modified: {r.modified.node_count} nodes, {r.modified.cpu_utilization}% CPU, {r.modified.latency_ms} ms latency</p></section></>}
 </>
}
