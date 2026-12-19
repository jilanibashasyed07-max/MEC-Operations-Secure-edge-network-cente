import { useEffect,useMemo,useState } from "react";
import { Cpu, MapPin, MemoryStick, Server, Search } from "lucide-react";
import { RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,Tooltip,ResponsiveContainer,RadialBarChart,RadialBar,Legend,ScatterChart,Scatter,XAxis,YAxis,ZAxis,Treemap } from "recharts";
import { api } from "../services/api";
import { ChartCard, EmptyState, PageHeader, StatusBadge, NodeMap } from "../components/DesignSystem";

export default function Nodes(){
 const role=(JSON.parse(localStorage.getItem("mec_user")||"{}").role||"user").toLowerCase();
 const [nodes,setNodes]=useState<any[]>([]);
 const [search,setSearch]=useState("");
 const [form,setForm]=useState({name:"",ip_address:"",location:"",bandwidth_mbps:1000,processing_capacity:100,cpu_capacity:8,memory_capacity_mb:16384,latitude:"",longitude:""});
 async function load(){setNodes((await api.get("/api/nodes")).data)}
 useEffect(()=>{load()},[]);
 async function add(e:React.FormEvent){
  e.preventDefault();
  const payload:any={...form,cpu_capacity:Number(form.cpu_capacity),memory_capacity_mb:Number(form.memory_capacity_mb)};
  if(payload.latitude==="") delete payload.latitude; else payload.latitude=Number(payload.latitude);
  if(payload.longitude==="") delete payload.longitude; else payload.longitude=Number(payload.longitude);
  await api.post("/api/nodes",payload);
  setForm({name:"",ip_address:"",location:"",bandwidth_mbps:1000,processing_capacity:100,cpu_capacity:8,memory_capacity_mb:16384,latitude:"",longitude:""});await load();
 }
 async function remove(id:number){await api.delete(`/api/nodes/${id}`);load()}
 async function toggle(n:any){await api.put(`/api/nodes/${n.id}`,{enabled:!n.enabled,status:!n.enabled?"Online":"Offline"});load()}
 async function edit(n:any){
  const location=window.prompt("Node location",n.location); if(location===null)return;
  const ip_address=window.prompt("IP address",n.ip_address)||n.ip_address;
  const bandwidth=Number(window.prompt("Bandwidth Mbps",String(n.bandwidth_mbps))||n.bandwidth_mbps);
  await api.put(`/api/nodes/${n.id}`,{location,ip_address,bandwidth_mbps:bandwidth});load();
 }
 const filtered=useMemo(()=>nodes.filter(n=>`${n.name} ${n.location} ${n.ip_address}`.toLowerCase().includes(search.toLowerCase())),[nodes,search]);
 const utilization=filtered.map(n=>({name:n.name,cpu:n.cpu_utilization,memory:n.memory_utilization}));
 const gauges=filtered.slice(0,6).map(n=>({name:n.name,cpu:n.cpu_utilization,memory:n.memory_utilization,fill:n.cpu_utilization>85?"#B91C1C":"#B298E7"}));
 return <>
 <PageHeader title="Edge Nodes" description="Manage and monitor the health of simulated edge infrastructure"/>
 {role==="admin"&&<form className="card form-grid" onSubmit={add}>
  <label>Node name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
  <label>IP address<input required value={form.ip_address} onChange={e=>setForm({...form,ip_address:e.target.value})}/></label>
  <label>Location<input required value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label>
  <label>Bandwidth (Mbps)<input type="number" value={form.bandwidth_mbps} onChange={e=>setForm({...form,bandwidth_mbps:+e.target.value})}/></label>
  <label>CPU cores<input type="number" value={form.cpu_capacity} onChange={e=>setForm({...form,cpu_capacity:+e.target.value})}/></label>
  <label>Memory (MB)<input type="number" value={form.memory_capacity_mb} onChange={e=>setForm({...form,memory_capacity_mb:+e.target.value})}/></label>
  <label>Latitude<input type="number" step="any" value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/></label>
  <label>Longitude<input type="number" step="any" value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/></label>
  <div className="form-actions"><button className="primary" type="submit">Add edge node</button></div>
 </form>}
 <div className="toolbar"><div className="search-field"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search nodes, location or IP"/></div></div>
 {utilization.length>0&&<div className="chart-grid chart-grid-2">
  <ChartCard title="Node resource radar" subtitle="CPU and memory profile"><ResponsiveContainer width="100%" height={250}>
   <RadarChart data={utilization.map(n=>({name:n.name,cpu:n.cpu,memory:n.memory}))}><PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis domain={[0,100]}/>
    <Radar name="CPU" dataKey="cpu" stroke="#B298E7" fill="#B298E7" fillOpacity={.35}/><Radar name="Memory" dataKey="memory" stroke="#B8E3E9" fill="#B8E3E9" fillOpacity={.35}/><Tooltip/>
   </RadarChart></ResponsiveContainer></ChartCard>
  <ChartCard title="Node resource treemap" subtitle="Relative utilization">
   <ResponsiveContainer width="100%" height={250}><Treemap data={utilization.map(n=>({name:n.name,size:Math.max(1,n.cpu+n.memory)}))} dataKey="size" stroke="#FFFFFF"><Tooltip/></Treemap></ResponsiveContainer>
  </ChartCard>
 </div>}
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Node capacity bubble map" subtitle="CPU, memory and bandwidth">
   <ResponsiveContainer width="100%" height={280}>
    <ScatterChart><XAxis type="number" dataKey="cpu" name="CPU" unit="%"/><YAxis type="number" dataKey="memory" name="Memory" unit="%"/><ZAxis type="number" dataKey="bandwidth" name="Bandwidth" range={[100,500]}/>
     <Tooltip/><Scatter name="Edge nodes" data={nodes.map(n=>({name:n.name,cpu:n.cpu_utilization,memory:n.memory_utilization,bandwidth:n.bandwidth_mbps}))} fill="#B298E7"/>
    </ScatterChart>
   </ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Geographic node distribution" subtitle="Registered coordinates, status, CPU, memory and latency">
   <NodeMap nodes={nodes}/>
  </ChartCard>
 </div>
  {gauges.length>0&&<div className="chart-grid chart-grid-3">
   {gauges.slice(0,3).map(node=><ChartCard key={node.name} title={node.name} subtitle="Node health gauge">
    <ResponsiveContainer width="100%" height={220}>
     <RadialBarChart cx="50%" cy="55%" innerRadius="72%" outerRadius="100%" data={[{name:"CPU",value:node.cpu,fill:node.fill},{name:"Memory",value:node.memory,fill:"#B8E3E9"}]} startAngle={210} endAngle={-30}>
      <RadialBar dataKey="value" background={{fill:"#F5F0FA"}} cornerRadius={8}/>
      <Tooltip formatter={(value:any,name:any)=>[`${Number(value).toFixed(1)}%`,name]}/>
      <Legend iconType="circle" formatter={()=>`${node.cpu.toFixed(1)}% CPU · ${node.memory.toFixed(1)}% memory`}/>
     </RadialBarChart>
    </ResponsiveContainer>
   </ChartCard>)}
  </div>}
 {filtered.length===0?<EmptyState title="No edge nodes found" description="Try a different search or add a new simulated node."/>:
 <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>Node</th><th>Location</th><th>Status</th><th><Cpu size={14}/> CPU</th><th><MemoryStick size={14}/> Memory</th><th><Server size={14}/> Capacity</th><th>Actions</th></tr></thead><tbody>
 {filtered.map(n=><tr key={n.id}>
  <td><strong>{n.name}</strong><small>{n.ip_address}</small></td>
  <td><span className="inline-icon"><MapPin size={14}/>{n.location}</span><small>{n.latitude},{n.longitude}</small></td>
  <td><StatusBadge status={n.enabled?"Online":n.status}>{n.enabled?n.status:"Offline"}</StatusBadge></td>
  <td><strong>{n.cpu_utilization}%</strong><small>{n.cpu_capacity} cores</small></td>
  <td><strong>{n.memory_utilization}%</strong><small>{n.memory_capacity_mb} MB</small></td>
  <td><strong>{n.bandwidth_mbps} Mbps</strong><small>{n.latency_ms} ms latency</small></td>
  <td>{role==="admin"?<div className="row-actions"><button className="button-quiet" onClick={()=>edit(n)}>Edit</button><button className="button-quiet" onClick={()=>toggle(n)}>{n.enabled?"Disable":"Enable"}</button><button className="button-danger" onClick={()=>remove(n.id)}>Delete</button></div>:<span className="muted">Read-only</span>}</td>
 </tr>)}
 </tbody></table></div></div>}
 </>;
}
