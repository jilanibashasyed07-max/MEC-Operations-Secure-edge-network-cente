import { useEffect,useState } from "react";
import { api } from "../services/api";

export default function Reports(){
 const [reports,setReports]=useState<any[]>([]);
 async function load(){setReports((await api.get("/api/reports")).data)}
 useEffect(()=>{load()},[]);
 async function download(){const res=await api.get("/api/reports/export",{responseType:"blob"});const url=URL.createObjectURL(res.data);const a=document.createElement("a");a.href=url;a.download="mec_allocations.csv";a.click();URL.revokeObjectURL(url)}
 return <><div className="page-title"><div><h1>Reports & Analytics</h1><p>Generated reports and exportable allocation records</p></div><button className="secondary" onClick={download}>Export CSV</button></div>
 <div className="report-grid">{reports.map(r=><article className="card report" key={r.id}><span className="badge blue">{r.report_type}</span><p>{r.content}</p><small>{new Date(r.created_at).toLocaleString()}</small></article>)}</div>
 {reports.length===0&&<div className="card empty"><h3>No reports yet</h3><p>Use the AI Assistant to generate a report.</p></div>}</>;
}
