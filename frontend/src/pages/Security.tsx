import { useEffect,useState } from "react";
import { api } from "../services/api";

export default function Security(){
 const role=(JSON.parse(localStorage.getItem("mec_user")||"{}").role||"user").toLowerCase();
 const [events,setEvents]=useState<any[]>([]);const [ip,setIp]=useState("");const [reason,setReason]=useState("Suspicious activity");
 async function load(){setEvents((await api.get("/api/security/events")).data)}
 useEffect(()=>{load()},[]);
 async function block(e:React.FormEvent){e.preventDefault();await api.post("/api/security/block-ip",{ip_address:ip,reason});setIp("");load()}
 return <><div className="page-title"><div><h1>Security Center</h1><p>Rule-based incident monitoring</p></div></div>
 {role==="admin"&&<form className="card node-form" onSubmit={block}><input required placeholder="IP address" value={ip} onChange={e=>setIp(e.target.value)}/><input value={reason} onChange={e=>setReason(e.target.value)}/><button className="danger">Block IP</button></form>}
 <div className="table card"><table><thead><tr><th>Event</th><th>Severity</th><th>Source IP</th><th>Description</th><th>Status</th></tr></thead><tbody>
 {events.map(e=><tr key={e.id}><td><strong>{e.event_type}</strong></td><td><span className={`badge ${e.severity==="High"?"red":e.severity==="Medium"?"amber":"blue"}`}>{e.severity}</span></td><td>{e.source_ip}</td><td>{e.description}</td><td>{e.status}</td></tr>)}
 </tbody></table></div></>;
}
