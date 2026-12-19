import { useEffect,useState } from "react";
import { api } from "../services/api";
import { Download } from "lucide-react";
import { EmptyState, PageHeader, ChartCard, MEC_CHART_COLORS, Timeline } from "../components/DesignSystem";
import { PieChart,Pie,Cell,ResponsiveContainer,Tooltip } from "recharts";

export default function Reports(){
 const [reports,setReports]=useState<any[]>([]);
 async function load(){setReports((await api.get("/api/reports")).data)}
 useEffect(()=>{load()},[]);
 async function download(){const res=await api.get("/api/reports/export",{responseType:"blob"});const url=URL.createObjectURL(res.data);const a=document.createElement("a");a.href=url;a.download="mec_allocations.csv";a.click();URL.revokeObjectURL(url)}
 const reportDistribution=Object.entries(reports.reduce((map:any,r:any)=>{map[r.report_type]=(map[r.report_type]||0)+1;return map;},{})).map(([name,value])=>({name,value}));
 return <><PageHeader title="Reports & Analytics" description="Generated reports and exportable allocation records" actions={<button className="secondary" onClick={download}><Download size={16}/>Export CSV</button>}/>
 {reports.length>0&&<div className="chart-grid chart-grid-2">
  <ChartCard title="Report distribution" subtitle="By report type">
   <ResponsiveContainer width="100%" height={230}><PieChart><Pie data={reportDistribution}
    dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={3}>{reportDistribution.map((_,i)=><Cell key={i} fill={MEC_CHART_COLORS[i%MEC_CHART_COLORS.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Report activity" subtitle="Most recently generated reports">
   <Timeline items={reports.slice(0,12).map(r=>({title:r.report_type,detail:String(r.content||"").slice(0,140),status:"Generated",time:r.created_at}))}/>
  </ChartCard>
 </div>}
 <div className="report-grid">{reports.map(r=><article className="card report" key={r.id}><span className="badge blue">{r.report_type}</span><p>{r.content}</p><small>{new Date(r.created_at).toLocaleString()}</small></article>)}</div>
 {reports.length===0&&<EmptyState title="No reports yet" description="Use the AI Assistant to generate a report."/>}</>;
}
