import { useEffect,useState } from "react";
import { api } from "../services/api";
import { FileText, Download } from "lucide-react";
import { EmptyState, PageHeader } from "../components/DesignSystem";

export default function Reports(){
 const [reports,setReports]=useState<any[]>([]);
 async function load(){setReports((await api.get("/api/reports")).data)}
 useEffect(()=>{load()},[]);
 async function download(){const res=await api.get("/api/reports/export",{responseType:"blob"});const url=URL.createObjectURL(res.data);const a=document.createElement("a");a.href=url;a.download="mec_allocations.csv";a.click();URL.revokeObjectURL(url)}
 return <><PageHeader title="Reports & Analytics" description="Generated reports and exportable allocation records" actions={<button className="secondary" onClick={download}><Download size={16}/>Export CSV</button>}/>
 <div className="report-grid">{reports.map(r=><article className="card report" key={r.id}><span className="badge blue">{r.report_type}</span><p>{r.content}</p><small>{new Date(r.created_at).toLocaleString()}</small></article>)}</div>
 {reports.length===0&&<EmptyState title="No reports yet" description="Use the AI Assistant to generate a report."/>}</>;
}
