import { useEffect,useState } from "react";
import { api } from "../services/api";

export default function Tasks(){
 const role=(JSON.parse(localStorage.getItem("mec_user")||"{}").role||"user").toLowerCase();
 const [tasks,setTasks]=useState<any[]>([]);const [allocation,setAllocation]=useState<any>(null);
 const [message,setMessage]=useState("");
 const [form,setForm]=useState({title:"",task_type:"compute",priority:2,required_cpu:20,required_memory:20,required_bandwidth:100});
 async function load(){setTasks((await api.get("/api/tasks")).data)}
 useEffect(()=>{load()},[]);
 async function submit(e:React.FormEvent){
  e.preventDefault();
  setMessage("");
  try {
   const {data}=await api.post("/api/tasks",form);
   await load();
   if(role==="admin"){
    await allocate(data.id);
   }else{
    setMessage("Task submitted successfully and is awaiting administrator allocation.");
    setForm({title:"",task_type:"compute",priority:2,required_cpu:20,required_memory:20,required_bandwidth:100});
   }
  }catch(error:any){
   setMessage(error.response?.data?.detail || "Task submission failed.");
  }
 }
 async function allocate(id:number){const {data}=await api.post(`/api/tasks/${id}/allocate`);setAllocation(data);load()}
 return <><div className="page-title"><div><h1>Task Allocation</h1><p>Deterministic weighted edge-node selection</p></div></div>
 {allocation&&<div className={`alert ${allocation.status==="Allocated"?"success":"error"}`}><strong>{allocation.status}</strong> — {allocation.reason}</div>}
 {message&&<div className={`alert ${message.includes("successfully")?"success":"error"}`}>{message}</div>}
 <form className="card node-form" onSubmit={submit}>
 <input required placeholder="Task title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
 <input placeholder="Type" value={form.task_type} onChange={e=>setForm({...form,task_type:e.target.value})}/>
 <input type="number" min="1" max="5" value={form.priority} onChange={e=>setForm({...form,priority:+e.target.value})}/>
 <input type="number" placeholder="CPU %" value={form.required_cpu} onChange={e=>setForm({...form,required_cpu:+e.target.value})}/>
 <input type="number" placeholder="Memory %" value={form.required_memory} onChange={e=>setForm({...form,required_memory:+e.target.value})}/>
 <input type="number" placeholder="Bandwidth Mbps" value={form.required_bandwidth} onChange={e=>setForm({...form,required_bandwidth:+e.target.value})}/>
 <button className="primary">{role==="admin"?"Create & allocate":"Submit task"}</button></form>
 <div className="table card"><table><thead><tr><th>Task</th><th>Type</th><th>Priority</th><th>Resources</th><th>Status</th><th></th></tr></thead><tbody>
 {tasks.map(t=><tr key={t.id}><td><strong>{t.title}</strong></td><td>{t.task_type}</td><td>{t.priority}</td><td>{t.required_cpu}% CPU · {t.required_memory}% RAM</td><td><span className={`badge ${t.status==="Allocated"?"green":"amber"}`}>{t.status}</span></td><td>{role==="admin"&&<button className="secondary" onClick={()=>allocate(t.id)}>Allocate</button>}</td></tr>)}
 </tbody></table></div></>;
}
