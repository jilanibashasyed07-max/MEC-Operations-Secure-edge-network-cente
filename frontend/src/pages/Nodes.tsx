import { useEffect,useState } from "react";
import { api } from "../services/api";

export default function Nodes(){
 const role=(JSON.parse(localStorage.getItem("mec_user")||"{}").role||"user").toLowerCase();
 const [nodes,setNodes]=useState<any[]>([]);
 const [form,setForm]=useState({name:"",ip_address:"",location:"",bandwidth_mbps:1000,processing_capacity:100});
 async function load(){setNodes((await api.get("/api/nodes")).data)}
 useEffect(()=>{load()},[]);
 async function add(e:React.FormEvent){e.preventDefault();await api.post("/api/nodes",form);setForm({name:"",ip_address:"",location:"",bandwidth_mbps:1000,processing_capacity:100});load()}
 async function remove(id:number){await api.delete(`/api/nodes/${id}`);load()}
 return <><div className="page-title"><div><h1>Edge Nodes</h1><p>Manage and monitor simulated compute nodes</p></div></div>
 {role==="admin"&&<form className="card node-form" onSubmit={add}>{(["name","ip_address","location"] as const).map(k=><input key={k} required placeholder={k.replace("_"," ")} value={(form as any)[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/>)}
 <input type="number" value={form.bandwidth_mbps} onChange={e=>setForm({...form,bandwidth_mbps:+e.target.value})}/><input type="number" value={form.processing_capacity} onChange={e=>setForm({...form,processing_capacity:+e.target.value})}/>
 <button className="primary">Add node</button></form>}
 <div className="table card"><table><thead><tr><th>Node</th><th>Location</th><th>Status</th><th>CPU</th><th>Memory</th><th>Latency</th><th></th></tr></thead><tbody>
 {nodes.map(n=><tr key={n.id}><td><strong>{n.name}</strong><br/><small>{n.ip_address}</small></td><td>{n.location}</td><td><span className={`badge ${n.status==="Online"?"green":"amber"}`}>{n.status}</span></td><td>{n.cpu_utilization}%</td><td>{n.memory_utilization}%</td><td>{n.latency_ms} ms</td><td>{role==="admin"&&<button className="danger" onClick={()=>remove(n.id)}>Delete</button>}</td></tr>)}
 </tbody></table></div></>;
}
