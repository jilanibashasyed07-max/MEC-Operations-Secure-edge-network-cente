import { useEffect,useState } from "react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { Download } from "lucide-react";
import { EmptyState, PageHeader, ChartCard, Timeline, DonutChart } from "../components/DesignSystem";

export default function Reports(){
 const [reports,setReports]=useState<any[]>([]);
 const [loading,setLoading]=useState(true);const [exporting,setExporting]=useState(false);
 const [error,setError]=useState("");const [message,setMessage]=useState("");
 async function load(){try{setReports((await api.get("/api/reports")).data);setError("")}catch(reason){setError(apiErrorMessage(reason,"Could not load reports."))}finally{setLoading(false)}}
 useEffect(()=>{load()},[]);
 async function download(){
  setError("");setMessage("");setExporting(true);
  try{
   const res=await api.get("/api/reports/export",{responseType:"blob"});
   const url=URL.createObjectURL(res.data);const a=document.createElement("a");a.href=url;a.download="mec_allocations.csv";document.body.appendChild(a);a.click();a.remove();
   window.setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage("CSV export downloaded.");
  }catch(reason){setError(apiErrorMessage(reason,"CSV export failed."))}
  finally{setExporting(false)}
 }
 const reportDistribution=Object.entries(reports.reduce((map:any,r:any)=>{map[r.report_type]=(map[r.report_type]||0)+1;return map;},{})).map(([name,value])=>({name,value:Number(value)}));
 return <><PageHeader title="Reports & Analytics" description="Generated reports and exportable allocation records" actions={<button className="secondary" onClick={download} disabled={exporting}><Download size={16}/>{exporting?"Exporting...":"Export CSV"}</button>}/>
 {error&&<div className="alert error" role="alert">{error}</div>}{message&&<div className="alert success" role="status">{message}</div>}
 {reports.length>0&&<div className="chart-grid chart-grid-2">
  <ChartCard title="Report distribution" subtitle="By report type">
   <DonutChart data={reportDistribution} totalLabel="Reports"/>
  </ChartCard>
  <ChartCard title="Report activity" subtitle="Most recently generated reports">
   <Timeline items={reports.slice(0,12).map(r=>({title:r.report_type,detail:String(r.content||"").slice(0,140),status:"Generated",time:r.created_at}))}/>
  </ChartCard>
 </div>}
 {loading?<div className="card settings-card" role="status">Loading reports...</div>:<>
 <div className="report-grid">{reports.map(r=><article className="card report" key={r.id}><span className="badge blue">{r.report_type}</span><p>{r.content}</p><small>{new Date(r.created_at).toLocaleString()}</small></article>)}</div>
 {reports.length===0&&<EmptyState title="No reports yet" description="Use the AI Assistant to generate a report."/>}</>}</>;
}
