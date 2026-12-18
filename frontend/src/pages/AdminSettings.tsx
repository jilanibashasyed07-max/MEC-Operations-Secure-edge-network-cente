import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function AdminSettings(){
 const [settings,setSettings]=useState<any[]>([]);
 const [key,setKey]=useState("network_latency_threshold");const [value,setValue]=useState("50");
 async function load(){setSettings((await api.get("/api/admin/settings")).data)}
 useEffect(()=>{load()},[]);
 async function save(e:React.FormEvent){e.preventDefault();await api.put("/api/admin/settings",{key,value});load()}
 return <><div className="page-title"><div><h1>System Settings</h1><p>Administrative configuration</p></div></div>
 <form className="card node-form" onSubmit={save}><input value={key} onChange={e=>setKey(e.target.value)} required/><input value={value} onChange={e=>setValue(e.target.value)} required/><button className="primary">Save setting</button></form>
 <div className="table card"><table><thead><tr><th>Key</th><th>Value</th></tr></thead><tbody>{settings.map(s=><tr key={s.id}><td>{s.key}</td><td>{s.value}</td></tr>)}</tbody></table></div></>;
}
