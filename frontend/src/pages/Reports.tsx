import { useEffect,useState } from "react";
import { api } from "../services/api";
import { FileText, Download } from "lucide-react";
import { EmptyState, PageHeader, ChartCard } from "../components/DesignSystem";
import { PieChart,Pie,Cell,ResponsiveContainer,Tooltip,RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,RadialBarChart,RadialBar } from "recharts";

export default function Reports(){
 const [reports,setReports]=useState<any[]>([]);
 async function load(){setReports((await api.get("/api/reports")).data)}
 useEffect(()=>{load()},[]);
 async function download(){const res=await api.get("/api/reports/export",{responseType:"blob"});const url=URL.createObjectURL(res.data);const a=document.createElement("a");a.href=url;a.download="mec_allocations.csv";a.click();URL.revokeObjectURL(url)}
 return <><PageHeader title="Reports & Analytics" description="Generated reports and exportable allocation records" actions={<button className="secondary" onClick={download}><Download size={16}/>Export CSV</button>}/>
 {reports.length>0&&<div className="chart-grid chart-grid-3">
  <ChartCard title="Report distribution" subtitle="By report type">
   <ResponsiveContainer width="100%" height={230}><PieChart><Pie data={Object.entries(reports.reduce((map:any,r:any)=>{map[r.report_type]=(map[r.report_type]||0)+1;return map;},{})).map(([name,value])=>({name,value}))}
    dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={3}>{["#2F80ED","#4FC3C4","#F2A65A","#17324D"].map((color,i)=><Cell key={i} fill={color}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Personal report profile" subtitle="Generated report coverage">
   <ResponsiveContainer width="100%" height={230}><RadarChart data={[
    {name:"Reports",value:reports.length},{name:"Coverage",value:Math.min(100,reports.length*20)},
    {name:"Recency",value:reports.length?100:0},{name:"Traceability",value:reports.length?85:0}
   ]}><PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis domain={[0,100]}/>
    <Radar name="Report profile" dataKey="value" stroke="#2F80ED" fill="#2F80ED" fillOpacity={.32}/><Tooltip/>
   </RadarChart></ResponsiveContainer>
  </ChartCard>
  <ChartCard title="Report completion" subtitle="Available generated summaries">
   <ResponsiveContainer width="100%" height={230}><RadialBarChart cx="50%" cy="55%" innerRadius="65%" outerRadius="100%" data={[{name:"Reports",value:Math.min(100,reports.length*20),fill:"#2F80ED"}]} startAngle={210} endAngle={-30}>
    <RadialBar dataKey="value" background={{fill:"#F0E8C7"}}/><Tooltip/>
   </RadialBarChart></ResponsiveContainer>
  </ChartCard>
 </div>}
 <div className="report-grid">{reports.map(r=><article className="card report" key={r.id}><span className="badge blue">{r.report_type}</span><p>{r.content}</p><small>{new Date(r.created_at).toLocaleString()}</small></article>)}</div>
 {reports.length===0&&<EmptyState title="No reports yet" description="Use the AI Assistant to generate a report."/>}</>;
}
