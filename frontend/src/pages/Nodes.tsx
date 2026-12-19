import { useEffect,useMemo,useState } from "react";
import { Cpu, MapPin, MemoryStick, Server, Search } from "lucide-react";
import { RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,Tooltip,ResponsiveContainer,Legend,ScatterChart,Scatter,XAxis,YAxis,ZAxis,Treemap,CartesianGrid } from "recharts";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { ChartCard, EmptyState, PageHeader, StatusBadge, NodeMap, RadialGauge, GaugeScale, UTILIZATION_BANDS } from "../components/DesignSystem";

export default function Nodes(){
 const role=(JSON.parse(localStorage.getItem("mec_user")||"{}").role||"user").toLowerCase();
 const [nodes,setNodes]=useState<any[]>([]);
 const [search,setSearch]=useState("");
 const [debouncedSearch,setDebouncedSearch]=useState("");
 const [loading,setLoading]=useState(true);
 const [busyAction,setBusyAction]=useState(false);
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [form,setForm]=useState({name:"",ip_address:"",location:"",bandwidth_mbps:1000,processing_capacity:100,cpu_capacity:8,memory_capacity_mb:16384,latitude:"",longitude:""});
 async function load(signal?:AbortSignal){setNodes((await api.get("/api/nodes",signal?{signal}:undefined)).data)}
 useEffect(()=>{const controller=new AbortController();load(controller.signal).catch(reason=>{if(!controller.signal.aborted)setError(apiErrorMessage(reason,"Could not load edge nodes."))}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});return()=>controller.abort()},[]);
 useEffect(()=>{const timer=window.setTimeout(()=>setDebouncedSearch(search),400);return()=>window.clearTimeout(timer)},[search]);
 async function add(e:React.FormEvent){
  e.preventDefault();
  setError("");setMessage("");setBusyAction(true);
  const payload:any={...form,cpu_capacity:Number(form.cpu_capacity),memory_capacity_mb:Number(form.memory_capacity_mb)};
  if(payload.latitude==="") delete payload.latitude; else payload.latitude=Number(payload.latitude);
  if(payload.longitude==="") delete payload.longitude; else payload.longitude=Number(payload.longitude);
  try{
   await api.post("/api/nodes",payload);
   setForm({name:"",ip_address:"",location:"",bandwidth_mbps:1000,processing_capacity:100,cpu_capacity:8,memory_capacity_mb:16384,latitude:"",longitude:""});
   await load();setMessage("Edge node added.");
  }catch(reason){setError(apiErrorMessage(reason,"Could not add the edge node."))}
  finally{setBusyAction(false)}
 }
 async function remove(id:number){
  if(!window.confirm("Delete this edge node? Tasks currently using it may be affected."))return;
  setError("");setMessage("");setBusyAction(true);
  try{await api.delete(`/api/nodes/${id}`);await load();setMessage("Edge node deleted.")}
  catch(reason){setError(apiErrorMessage(reason,"Could not delete the edge node."))}
  finally{setBusyAction(false)}
 }
 async function toggle(n:any){
  setError("");setMessage("");setBusyAction(true);
  try{await api.put(`/api/nodes/${n.id}`,{enabled:!n.enabled,status:!n.enabled?"Online":"Offline"});await load();setMessage(`Edge node ${n.enabled?"disabled":"enabled"}.`)}
  catch(reason){setError(apiErrorMessage(reason,"Could not update the edge node."))}
  finally{setBusyAction(false)}
 }
 async function edit(n:any){
  const location=window.prompt("Node location",n.location); if(location===null)return;
  const ip_address=window.prompt("IP address",n.ip_address);if(ip_address===null)return;
  const bandwidthInput=window.prompt("Bandwidth Mbps",String(n.bandwidth_mbps));if(bandwidthInput===null)return;
  const bandwidth=Number(bandwidthInput);
  if(!location.trim()||!ip_address.trim()||!Number.isFinite(bandwidth)||bandwidth<=0){setError("Location, IP address, and positive bandwidth are required.");return}
  setError("");setMessage("");setBusyAction(true);
  try{await api.put(`/api/nodes/${n.id}`,{location:location.trim(),ip_address:ip_address.trim(),bandwidth_mbps:bandwidth});await load();setMessage("Edge node updated.")}
  catch(reason){setError(apiErrorMessage(reason,"Could not update the edge node."))}
  finally{setBusyAction(false)}
 }
 const filtered=useMemo(()=>nodes.filter(n=>`${n.name} ${n.location} ${n.ip_address}`.toLowerCase().includes(debouncedSearch.toLowerCase())),[nodes,debouncedSearch]);
 const utilization=filtered.map(n=>({name:n.name,cpu:n.cpu_utilization,memory:n.memory_utilization}));
 const gauges=filtered.slice(0,3).map(n=>({name:n.name,cpu:Number(n.cpu_utilization)||0,memory:Number(n.memory_utilization)||0}));
 return <>
 <PageHeader title="Edge Nodes" description="Manage and monitor the health of simulated edge infrastructure"/>
 {error&&<div className="alert error" role="alert">{error}</div>}{message&&<div className="alert success" role="status">{message}</div>}
 {role==="admin"&&<form className="card form-grid" onSubmit={add}>
  <label>Node name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
  <label>IP address<input required value={form.ip_address} onChange={e=>setForm({...form,ip_address:e.target.value})}/></label>
  <label>Location<input required value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label>
  <label>Bandwidth (Mbps)<input type="number" value={form.bandwidth_mbps} onChange={e=>setForm({...form,bandwidth_mbps:+e.target.value})}/></label>
  <label>CPU cores<input type="number" value={form.cpu_capacity} onChange={e=>setForm({...form,cpu_capacity:+e.target.value})}/></label>
  <label>Memory (MB)<input type="number" value={form.memory_capacity_mb} onChange={e=>setForm({...form,memory_capacity_mb:+e.target.value})}/></label>
  <label>Latitude<input type="number" step="any" value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/></label>
  <label>Longitude<input type="number" step="any" value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/></label>
  <div className="form-actions"><button className="primary" type="submit" disabled={busyAction}>{busyAction?"Saving...":"Add edge node"}</button></div>
 </form>}
 <div className="toolbar"><div className="search-field"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search nodes, location or IP"/></div></div>
 {utilization.length>0&&<div className="chart-grid chart-grid-2">
  <ChartCard title="Node resource radar" subtitle="CPU and memory profile"><ResponsiveContainer width="100%" height={250}>
   <RadarChart data={utilization.map(n=>({name:n.name,cpu:n.cpu,memory:n.memory}))}><PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis domain={[0,100]} tickFormatter={value=>`${value}%`}/>
    <Radar name="CPU" dataKey="cpu" stroke="#B298E7" fill="#B298E7" fillOpacity={.35}/><Radar name="Memory" dataKey="memory" stroke="#B8E3E9" fill="#B8E3E9" fillOpacity={.35}/>
    <Tooltip formatter={value=>[`${Number(value).toFixed(1)}%`]}/><Legend/>
   </RadarChart></ResponsiveContainer></ChartCard>
  <ChartCard title="Node resource treemap" subtitle="Relative utilization">
   <ResponsiveContainer width="100%" height={220}><Treemap data={utilization.map(n=>({name:n.name,size:Math.max(1,n.cpu+n.memory)}))} dataKey="size" stroke="#FFFFFF"><Tooltip formatter={value=>[`${Number(value).toFixed(1)}% combined load`,"CPU + memory"]}/></Treemap></ResponsiveContainer>
  </ChartCard>
 </div>}
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Node capacity bubble map" subtitle="CPU, memory and bandwidth">
   <ResponsiveContainer width="100%" height={280}>
    <ScatterChart margin={{top:8,right:12,bottom:22,left:16}}><CartesianGrid strokeDasharray="3 3"/><XAxis type="number" dataKey="cpu" name="CPU" unit="%" label={{value:"CPU utilization (%)",position:"insideBottom",offset:-14}}/><YAxis type="number" dataKey="memory" name="Memory" unit="%" label={{value:"Memory utilization (%)",angle:-90,position:"insideLeft"}}/><ZAxis type="number" dataKey="bandwidth" name="Bandwidth" unit=" Mbps" range={[100,500]}/>
     <Tooltip/><Scatter name="Edge nodes" data={nodes.map(n=>({name:n.name,cpu:n.cpu_utilization,memory:n.memory_utilization,bandwidth:n.bandwidth_mbps}))} fill="#B298E7"/>
    </ScatterChart>
   </ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Geographic node distribution" subtitle="Registered coordinates, status, CPU, memory and latency">
   <NodeMap nodes={nodes}/>
  </ChartCard>
 </div>
  {gauges.length>0&&<div className="chart-grid chart-grid-3">
   {gauges.map(node=><ChartCard key={node.name} title={node.name} subtitle="Resource utilization">
    <div className="gauge-pair">
     <RadialGauge label="CPU" value={node.cpu} showScale={false}/>
     <RadialGauge label="Memory" value={node.memory} showScale={false}/>
    </div>
    <GaugeScale bands={UTILIZATION_BANDS}/>
   </ChartCard>)}
  </div>}
 {loading?<div className="card settings-card" role="status">Loading edge nodes...</div>:filtered.length===0?<EmptyState title="No edge nodes found" description="Try a different search or add a new simulated node."/>:
 <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>Node</th><th>Location</th><th>Status</th><th><Cpu size={14}/> CPU</th><th><MemoryStick size={14}/> Memory</th><th><Server size={14}/> Capacity</th><th>Actions</th></tr></thead><tbody>
 {filtered.map(n=><tr key={n.id}>
  <td><strong>{n.name}</strong><small>{n.ip_address}</small></td>
  <td><span className="inline-icon"><MapPin size={14}/>{n.location}</span><small>{n.latitude},{n.longitude}</small></td>
  <td><StatusBadge status={n.enabled?"Online":n.status}>{n.enabled?n.status:"Offline"}</StatusBadge></td>
  <td><strong>{n.cpu_utilization}%</strong><small>{n.cpu_capacity} cores</small></td>
  <td><strong>{n.memory_utilization}%</strong><small>{n.memory_capacity_mb} MB</small></td>
  <td><strong>{n.bandwidth_mbps} Mbps</strong><small>{n.latency_ms} ms latency</small></td>
  <td>{role==="admin"?<div className="row-actions"><button className="button-quiet" onClick={()=>edit(n)} disabled={busyAction}>Edit</button><button className="button-quiet" onClick={()=>toggle(n)} disabled={busyAction}>{n.enabled?"Disable":"Enable"}</button><button className="button-danger" onClick={()=>remove(n.id)} disabled={busyAction}>Delete</button></div>:<span className="muted">Read-only</span>}</td>
 </tr>)}
 </tbody></table></div></div>}
 </>;
}
