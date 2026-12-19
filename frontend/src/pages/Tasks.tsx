import { useEffect, useState } from "react";
import { api } from "../services/api";
import { CalendarGrid, KanbanBoard, PriorityPill } from "../components/WorkspaceMotion";
import { Tooltip,ResponsiveContainer,PieChart,Pie,Cell,RadialBarChart,RadialBar } from "recharts";
import { ChartCard, PageHeader, EmptyState } from "../components/DesignSystem";

export default function Tasks() {
  const role = (JSON.parse(localStorage.getItem("mec_user") || "{}").role || "user").toLowerCase();
  const [tasks,setTasks] = useState<any[]>([]);
  const [taskDetails,setTaskDetails] = useState<any[]>([]);
  const [allocation,setAllocation] = useState<any>(null);
  const [eligible,setEligible] = useState<any[]>([]);
  const [message,setMessage] = useState("");
  const [selectedNode,setSelectedNode] = useState<string|null>(null);
  const [form,setForm] = useState({
    title:"", task_type:"compute", priority:2,
    required_cpu:2, required_memory:1024, required_memory_mb:1024,
    required_bandwidth:50, max_latency_ms:100, task_size_mb:100,
    user_latitude:"", user_longitude:"",
  });

  async function load() {
    const rows=(await api.get("/api/tasks")).data;
    setTasks(rows);
    const details=await Promise.all(rows.map(async (task:any) => {
      try { return (await api.get(`/api/tasks/${task.id}/allocation`)).data; }
      catch { return null; }
    }));
    setTaskDetails(details.filter(Boolean));
  }

  useEffect(()=>{load()},[]);

  async function submit(e:React.FormEvent) {
    e.preventDefault();
    setMessage("");
    try {
      const payload:any={...form,
        required_memory_mb: Number(form.required_memory_mb),
        required_memory: Number(form.required_memory_mb),
        required_cpu:Number(form.required_cpu),
        required_bandwidth:Number(form.required_bandwidth),
        max_latency_ms:Number(form.max_latency_ms),
        task_size_mb:Number(form.task_size_mb),
      };
      if(payload.user_latitude==="") delete payload.user_latitude;
      else payload.user_latitude=Number(payload.user_latitude);
      if(payload.user_longitude==="") delete payload.user_longitude;
      else payload.user_longitude=Number(payload.user_longitude);
      const {data}=await api.post("/api/tasks",payload);
      const allocationRecord=data.allocation;
      setAllocation(allocationRecord);
      setEligible(data.eligible_nodes || []);
      setMessage(allocationRecord.status==="ASSIGNED"
        ? `Task submitted and automatically assigned to ${data.selected_node?.name || "an edge node"}.`
        : "Task submitted, but no suitable edge node is currently available. It is WAITING and will be retried.");
      setForm({title:"",task_type:"compute",priority:2,required_cpu:2,required_memory:1024,
        required_memory_mb:1024,required_bandwidth:50,max_latency_ms:100,task_size_mb:100,
        user_latitude:"",user_longitude:""});
      await load();
    } catch(error:any) {
      setMessage(error.response?.data?.detail || "Task submission failed.");
    }
  }

  async function allocate(id:number) {
    const {data}=await api.post(`/api/tasks/${id}/allocate`);
    setAllocation(data); await load();
  }

  async function retry(id:number) {
    const {data}=await api.post(`/api/tasks/${id}/retry`);
    setAllocation(data.allocation); setMessage(data.task.status==="ASSIGNED"?"Task successfully assigned after retry.":"Task is still waiting for a suitable edge node."); await load();
  }

  async function reassign(id:number,nodeId:string) {
    if(!nodeId) return;
    await api.post(`/api/tasks/${id}/reassign`,{node_id:Number(nodeId)});
    setMessage("Task reassigned successfully."); await load();
  }

  const statusDistribution=["PENDING","ASSIGNED","PROCESSING","COMPLETED","WAITING","FAILED"].map(status=>({
    name:status,value:tasks.filter(task=>task.status===status).length,
  })).filter(item=>item.value>0);
  const nodeDistribution=taskDetails.reduce((items:any[],detail:any)=>{
    if(!detail.selected_node)return items;
    const name=detail.selected_node.name;
    const found=items.find(item=>item.name===name);
    const latency=Number(detail.selected_node.latency_ms)||0;
    if(found){found.value+=1;found.latencyTotal+=latency}
    else items.push({name,value:1,latencyTotal:latency});
    return items;
  },[]);
  const allocatedTasks=tasks.filter(task=>["ASSIGNED","PROCESSING","COMPLETED"].includes(task.status)).length;
  const visibleTasks=selectedNode?tasks.filter(task=>taskDetails.find(detail=>detail.task?.id===task.id)?.selected_node?.name===selectedNode):tasks;
  async function changePriority(id:number,priority:number){
    await api.patch(`/api/tasks/${id}/priority`,{priority});
    await load();
  }
  async function changeStatus(id:number,status:string){
    try{
      await api.patch(`/api/tasks/${id}/status`,{status});
      await load();
    }catch(error:any){
      setMessage(error.response?.data?.detail || "Task status update failed.");
    }
  }

  return <>
    <PageHeader title="Task Allocation" description="Automatic deterministic edge-node selection"/>
    {message&&<div className={`alert ${allocation?.status==="ASSIGNED"?"success":message.includes("successfully")?"success":"error"}`}>{message}</div>}

    {allocation&&<section className="card chart-card allocation-result">
      <h2>Automatic allocation result</h2>
      {allocation.node_id ? (
        <p><strong>Selected edge node:</strong> {taskDetails.find(d=>d.allocation?.id===allocation.id)?.selected_node?.name || `Node #${allocation.node_id}`}</p>
      ) : <p><strong>No node selected.</strong></p>}
      <p><strong>Status:</strong> {tasks.find(t=>t.id===allocation.task_id)?.status || allocation.status}</p>
      <p><strong>Estimated latency:</strong> {allocation.estimated_latency} ms</p>
      <p><strong>Allocation score:</strong> {allocation.score}/100</p>
      <p>{allocation.reason}</p>
    </section>}

    <form className="card node-form" onSubmit={submit}>
      <input required placeholder="Task title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
      <input placeholder="Task type" value={form.task_type} onChange={e=>setForm({...form,task_type:e.target.value})}/>
      <input type="number" min="1" placeholder="CPU cores" value={form.required_cpu} onChange={e=>setForm({...form,required_cpu:+e.target.value})}/>
      <input type="number" min="1" placeholder="Memory MB" value={form.required_memory_mb} onChange={e=>setForm({...form,required_memory_mb:+e.target.value,required_memory:+e.target.value})}/>
      <input type="number" min="1" placeholder="Bandwidth Mbps" value={form.required_bandwidth} onChange={e=>setForm({...form,required_bandwidth:+e.target.value})}/>
      <input type="number" min="1" placeholder="Maximum latency ms" value={form.max_latency_ms} onChange={e=>setForm({...form,max_latency_ms:+e.target.value})}/>
      <input type="number" min="1" placeholder="Task size MB" value={form.task_size_mb} onChange={e=>setForm({...form,task_size_mb:+e.target.value})}/>
      <input type="number" step="any" placeholder="Your latitude" value={form.user_latitude} onChange={e=>setForm({...form,user_latitude:e.target.value})}/>
      <input type="number" step="any" placeholder="Your longitude" value={form.user_longitude} onChange={e=>setForm({...form,user_longitude:e.target.value})}/>
      <button className="primary" type="submit">Submit task</button>
    </form>

    {eligible.length>0&&<div className="table card"><h2 style={{padding:"14px 14px 0"}}>Edge-node comparison</h2><table><thead><tr><th>Node</th><th>Location</th><th>Available CPU</th><th>Available memory</th><th>Latency</th><th>Score</th><th>Result</th></tr></thead><tbody>
      {eligible.map(n=><tr key={n.node_id} style={n.eligible?{}:{opacity:.65}}><td><strong>{n.name}</strong></td><td>{n.location}</td><td>{n.available_cpu} cores</td><td>{n.available_memory_mb} MB</td><td>{n.latency_ms} ms</td><td>{n.score}/100</td><td><span className={`badge ${n.eligible?"green":"red"}`}>{n.eligible?"Eligible":n.exclusion_reasons.join(", ")}</span></td></tr>)}
    </tbody></table></div>}

    {tasks.length>0&&<div className="chart-grid chart-grid-3">
      <ChartCard title="Task processing status" subtitle="Radial status distribution">
       <ResponsiveContainer width="100%" height={240}>
        <RadialBarChart cx="50%" cy="55%" innerRadius="45%" outerRadius="100%" data={statusDistribution.map((item,i)=>({name:item.name,value:item.value,fill:["#B8E3E9","#B298E7","#F5B8D5","#F9BEDD","#B8E3E9","#B42332"][i]}))} startAngle={210} endAngle={-30}>
         <RadialBar dataKey="value" background={{fill:"#F5F0FA"}}/>
         <Tooltip/>
        </RadialBarChart>
       </ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Task allocation distribution" subtitle="Tasks assigned to each edge node">{nodeDistribution.length===0?<EmptyState title="No active allocations" description="This distribution will appear when tasks are assigned to edge nodes."/>:<ResponsiveContainer width="100%" height={240}><PieChart><Pie data={nodeDistribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82} paddingAngle={3}>{nodeDistribution.map((_,i)=><Cell key={i} fill={["#B298E7","#B8E3E9","#F5B8D5","#F9BEDD"][i%4]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer>}</ChartCard>
      <ChartCard title="Task lifecycle funnel" subtitle="Current stage volume">
       <div className="task-funnel">
        {[
          {stage:"Submitted",value:tasks.length},
          {stage:"Assigned",value:tasks.filter(t=>["ASSIGNED","PROCESSING","COMPLETED"].includes(t.status)).length},
          {stage:"Processing",value:tasks.filter(t=>["PROCESSING","COMPLETED"].includes(t.status)).length},
          {stage:"Completed",value:tasks.filter(t=>t.status==="COMPLETED").length},
        ].map((item,i)=><div key={item.stage} style={{width:`${100-i*12}%`}}><span>{item.stage}</span><strong>{item.value}</strong></div>)}
       </div>
      </ChartCard>
       <ChartCard title="Task-to-node allocation topology" subtitle="Select an edge node to filter the task table by actual allocations" className="chart-full">
        <svg className="task-sankey" viewBox="0 0 700 260" role="img" aria-label="Task-to-node allocation topology">
          <defs>
           <linearGradient id="taskFlowPastel" x1="0" x2="1"><stop offset="0" stopColor="#B298E7"/><stop offset="1" stopColor="#B8E3E9"/></linearGradient>
          </defs>
          {allocatedTasks>0&&<path d="M170 130 C220 130 225 130 275 130" fill="none" stroke="url(#taskFlowPastel)" strokeWidth={Math.max(3,Math.min(16,allocatedTasks))} opacity=".7"/>}
          <rect x="20" y="105" width="150" height="50" rx="10" fill="#B298E7" stroke="#6B5689"/>
          <text x="95" y="126" textAnchor="middle" fill="#30243D" fontSize="12">Submitted</text>
          <text x="95" y="145" textAnchor="middle" fill="#30243D" fontSize="11">{tasks.length}</text>
          <rect x="275" y="105" width="150" height="50" rx="10" fill="#B8E3E9" stroke="#6B5689"/>
          <text x="350" y="126" textAnchor="middle" fill="#30243D" fontSize="12">Allocated</text>
          <text x="350" y="145" textAnchor="middle" fill="#30243D" fontSize="11">{allocatedTasks}</text>
          {nodeDistribution.slice(0,4).map((node,i)=>{
            const y=24+i*58;
            return <g key={`${node.name}-${i}`} role="button" tabIndex={0} aria-label={`Filter tasks assigned to ${node.name}`} style={{cursor:"pointer"}}
              onClick={()=>setSelectedNode(current=>current===node.name?null:node.name)}
              onKeyDown={event=>{
                if(event.key==="Enter"||event.key===" "){
                  event.preventDefault();
                  setSelectedNode(current=>current===node.name?null:node.name);
                }
              }}>
              <title>{node.name}: {node.value} allocated tasks, {Math.round(node.latencyTotal/node.value)} ms latency</title>
              <path d={`M425 130 C470 130 480 ${y+22} 525 ${y+22}`} fill="none" stroke="url(#taskFlowPastel)" strokeWidth={Math.max(3,Math.min(16,node.value))} opacity=".7"/>
              <rect x="525" y={y} width="155" height="44" rx="9" fill="#F9BEDD" stroke="#C49AB0"/>
              <text x="602" y={y+18} textAnchor="middle" fill="#30243D" fontSize="11">{node.name}</text>
              <text x="602" y={y+34} textAnchor="middle" fill="#493C52" fontSize="10">{node.value} tasks · {Math.round(node.latencyTotal/node.value)} ms</text>
            </g>;
          })}
        </svg>
       </ChartCard>
    </div>}
    <div className="workspace-section">
      <section className="card chart-card">
        <h2>Task workspace</h2>
        <KanbanBoard tasks={tasks} role={role} onStatusChange={changeStatus}
          onPriorityChange={changePriority}/>
      </section>
      <CalendarGrid activities={tasks.map(t=>({created_at:t.created_at}))}/>
    </div>

    <div className="table card" style={{marginTop:"16px"}}>{selectedNode&&<div className="table-filter"><span>Showing tasks assigned to <strong>{selectedNode}</strong></span><button className="button-quiet" onClick={()=>setSelectedNode(null)}>Clear filter</button></div>}<table><thead><tr><th>Task</th><th>Requirements</th><th>Status</th><th>Selected node</th><th>Estimated latency</th><th>Actions</th></tr></thead><tbody>
      {visibleTasks.map(t=>{
        const detail=taskDetails.find(d=>d.task?.id===t.id);
        const selected=detail?.selected_node;
        return <tr key={t.id}>
          <td><strong>{t.title}</strong><br/><small>{t.task_type}</small></td>
          <td>{t.required_cpu} cores · {t.required_memory_mb||t.required_memory} MB · {t.max_latency_ms||100} ms max</td>
          <td><span className={`badge ${t.status==="ASSIGNED"||t.status==="COMPLETED"?"green":t.status==="WAITING"||t.status==="FAILED"?"red":"amber"}`}>{t.status}</span></td>
          <td>{selected?`${selected.name} — ${selected.location}`:"Not assigned"}</td>
          <td>{detail?.allocation?.estimated_latency ? `${detail.allocation.estimated_latency} ms`:"-"}</td>
          <td>{(t.status==="WAITING"||t.status==="FAILED")&&<button className="secondary" onClick={()=>retry(t.id)}>Retry</button>}
          {role==="admin"&&selected&&<select aria-label="Reassign task" onChange={e=>reassign(t.id,e.target.value)} defaultValue=""><option value="" disabled>Reassign</option>{eligible.map(n=><option key={n.node_id} value={n.node_id}>{n.name}</option>)}</select>}
          {role==="admin"&&!t.status.startsWith("ALLOC")&&<button className="secondary" onClick={()=>allocate(t.id)}>Recalculate</button>}</td>
        </tr>;
      })}{visibleTasks.length===0&&<tr><td colSpan={6}>{selectedNode?"No tasks are assigned to this node.":"No tasks found."}</td></tr>}
    </tbody></table></div>
  </>;
}
