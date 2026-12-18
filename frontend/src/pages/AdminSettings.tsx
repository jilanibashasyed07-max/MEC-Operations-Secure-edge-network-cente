import { useEffect, useState } from "react";
import { api } from "../services/api";
import { PageHeader, EmptyState } from "../components/DesignSystem";

export default function AdminSettings(){
 const [settings,setSettings]=useState<any[]>([]);
 const [key,setKey]=useState("network_latency_threshold");const [value,setValue]=useState("50");
 async function load(){setSettings((await api.get("/api/admin/settings")).data)}
 useEffect(()=>{load()},[]);
 async function save(e:React.FormEvent){e.preventDefault();await api.put("/api/admin/settings",{key,value});load()}
 return <><PageHeader title="System Settings" description="Administrative configuration"/>
 <form className="card form-inline" onSubmit={save}><label>Setting key<input value={key} onChange={e=>setKey(e.target.value)} required/></label><label>Setting value<input value={value} onChange={e=>setValue(e.target.value)} required/></label><button className="primary">Save setting</button></form>
 {settings.length===0?<EmptyState title="No custom settings" description="Saved system settings will appear here."/>:
 <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>Key</th><th>Value</th></tr></thead><tbody>{settings.map(s=><tr key={s.id}><td><strong>{s.key}</strong></td><td>{s.value}</td></tr>)}</tbody></table></div></div>}</>;
}
