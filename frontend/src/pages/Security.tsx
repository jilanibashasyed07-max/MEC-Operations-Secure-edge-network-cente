import { useEffect,useMemo,useState } from "react";
import { Bell, ShieldCheck } from "lucide-react";
import { BarChart,Bar,XAxis,YAxis,CartesianGrid,Tooltip,ResponsiveContainer,PieChart,Pie,Cell,LineChart,Line } from "recharts";
import { api } from "../services/api";
import { ChartCard, EmptyState, PageHeader, StatusBadge } from "../components/DesignSystem";

const colors=["#B91C1C","#CE8946","#D4AF37","#BDB76B"];
export default function Security(){
 const role=(JSON.parse(localStorage.getItem("mec_user")||"{}").role||"user").toLowerCase();
 const [events,setEvents]=useState<any[]>([]);
 const [ip,setIp]=useState("");const [reason,setReason]=useState("Suspicious activity");
 async function load(){setEvents((await api.get("/api/security/events")).data)}
 useEffect(()=>{load()},[]);
 async function block(e:React.FormEvent){e.preventDefault();await api.post("/api/security/block-ip",{ip_address:ip,reason});setIp("");load()}
 const severity=useMemo(()=>["High","Medium","Low"].map(name=>({name,value:events.filter(e=>e.severity===name).length})).filter(x=>x.value>0),[events]);
 const categories=useMemo(()=>{const map=new Map<string,number>();events.forEach(e=>map.set(e.event_type,(map.get(e.event_type)||0)+1));return [...map].map(([name,value])=>({name,value}))},[events]);
 const timeline=useMemo(()=>events.slice(0,40).map((e,i)=>({name:i+1,count:1,severity:e.severity,time:e.created_at})).reverse(),[events]);
 return <>
 <PageHeader title="Security Center" description="Rule-based incident monitoring and simulated threat telemetry"
  actions={role==="admin"?<span className="page-status"><Bell size={16}/> {events.filter(e=>e.status==="Open").length} open alerts</span>:undefined}/>
 {role==="admin"&&<form className="card form-inline" onSubmit={block}><label>IP address<input required value={ip} onChange={e=>setIp(e.target.value)} placeholder="192.0.2.1"/></label><label>Reason<input value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="button-danger-solid" type="submit"><ShieldCheck size={16}/>Block IP</button></form>}
 {events.length===0?<EmptyState title="No security events" description="No rule-based incidents have been recorded."/>:
 <>
 <div className="chart-grid chart-grid-3">
  <ChartCard title="Events over time" subtitle="Most recent incidents"><ResponsiveContainer width="100%" height={220}><LineChart data={timeline}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" hide/><YAxis allowDecimals={false}/><Tooltip/><Line type="monotone" dataKey="count" stroke="#D4AF37" strokeWidth={3} dot={{r:3}}/></LineChart></ResponsiveContainer></ChartCard>
  <ChartCard title="Threat severity" subtitle="Distribution"><ResponsiveContainer width="100%" height={220}><PieChart><Pie data={severity} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>{severity.map((_,i)=><Cell key={i} fill={colors[i]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></ChartCard>
  <ChartCard title="Event categories" subtitle="Rule matches"><ResponsiveContainer width="100%" height={220}><BarChart data={categories} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false}/><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="name" width={120} tick={{fontSize:10}}/><Tooltip/><Bar dataKey="value" fill="#CE8946" radius={[0,6,6,0]}/></BarChart></ResponsiveContainer></ChartCard>
 </div>
 <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>Event</th><th>Severity</th><th>Source IP</th><th>Description</th><th>Status</th></tr></thead><tbody>
 {events.map(e=><tr key={e.id}><td><strong>{e.event_type}</strong></td><td><StatusBadge status={e.severity}/></td><td>{e.source_ip}</td><td>{e.description}</td><td><StatusBadge status={e.status}/></td></tr>)}
 </tbody></table></div></div>
 </>}
 </>;
}
