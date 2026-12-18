import { useEffect,useState } from "react";
import { api } from "../services/api";

export default function Nodes(){
 const role=(JSON.parse(localStorage.getItem("mec_user")||"{}").role||"user").toLowerCase();
 const [nodes,setNodes]=useState<any[]>([]);
 const [form,setForm]=useState({name:"",ip_address:"",location:"",bandwidth_mbps:1000,processing_capacity:100,cpu_capacity:8,memory_capacity_mb:16384,latitude:"",longitude:""});
 async function load(){setNodes((await api.get("/api/nodes")).data)}
 useEffect(()=>{load()},[]);
 async function add(e:React.FormEvent){
  e.preventDefault();
  const payload:any={...form,cpu_capacity:Number(form.cpu_capacity),memory_capacity_mb:Number(form.memory_capacity_mb)};
  if(payload.latitude==="") delete payload.latitude; else payload.latitude=Number(payload.latitude);
  if(payload.longitude==="") delete payload.longitude; else payload.longitude=Number(payload.longitude);
  await api.post("/api/nodes",payload);
  setForm({name:"",ip_address:"",location:"",bandwidth_mbps:1000,processing_capacity:100,cpu_capacity:8,memory_capacity_mb:16384,latitude:"",longitude:""});load()
 }
 async function remove(id:number){await api.delete(`/api/nodes/${id}`);load()}
 async function toggle(n:any){await api.put(`/api/nodes/${n.id}`,{enabled:!n.enabled,status:!n.enabled?"Online":"Offline"});load()}
 async function edit(n:any){
  const location=window.prompt("Node location",n.location);
  if(location===null) return;
  const ip_address=window.prompt("IP address",n.ip_address)||n.ip_address;
  const bandwidth=Number(window.prompt("Bandwidth Mbps",String(n.bandwidth_mbps))||n.bandwidth_mbps);
  await api.put(`/api/nodes/${n.id}`,{location,ip_address,bandwidth_mbps:bandwidth});load();
 }
 return <><div className="page-title"><div><h1>Edge Nodes</h1><p>Manage and monitor simulated compute nodes</p></div></div>
 {role==="admin"&&<form className="card node-form" onSubmit={add}>{(["name","ip_address","location"] as const).map(k=><input key={k} required placeholder={k.replace("_"," ")} value={(form as any)[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/>)}
 <input type="number" placeholder="Bandwidth Mbps" value={form.bandwidth_mbps} onChange={e=>setForm({...form,bandwidth_mbps:+e.target.value})}/>
 <input type="number" placeholder="CPU cores" value={form.cpu_capacity} onChange={e=>setForm({...form,cpu_capacity:+e.target.value})}/>
 <input type="number" placeholder="Memory MB" value={form.memory_capacity_mb} onChange={e=>setForm({...form,memory_capacity_mb:+e.target.value})}/>
 <input type="number" step="any" placeholder="Latitude" value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/>
 <input type="number" step="any" placeholder="Longitude" value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/>
 <button className="primary">Add node</button></form>}
 <div className="table card"><table><thead><tr><th>Node</th><th>Location</th><th>Status</th><th>CPU</th><th>Memory</th><th>Latency</th><th></th></tr></thead><tbody>
 {nodes.map(n=><tr key={n.id}><td><strong>{n.name}</strong><br/><small>{n.ip_address}</small></td><td>{n.location}<br/><small>{n.latitude},{n.longitude}</small></td><td><span className={`badge ${n.status==="Online"?"green":"amber"}`}>{n.status}</span></td><td>{n.cpu_utilization}% of {n.cpu_capacity} cores</td><td>{n.memory_utilization}% of {n.memory_capacity_mb} MB</td><td>{n.latency_ms} ms</td><td> {role==="admin"&&<><button className="secondary" onClick={()=>edit(n)}>Edit</button> <button className="secondary" onClick={()=>toggle(n)}>{n.enabled?"Disable":"Enable"}</button> <button className="danger" onClick={()=>remove(n.id)}>Delete</button></>}</td></tr>)}
 </tbody></table></div></>;
}
