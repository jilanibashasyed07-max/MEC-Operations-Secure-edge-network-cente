import { useEffect, useState } from "react";
import { api } from "../services/api";
import { Boxes, Gauge, ShieldCheck, FileChartColumn } from "lucide-react";

export default function UserDashboard() {
  const [summary,setSummary]=useState<any>({});
  useEffect(()=>{api.get("/api/dashboard/user-summary").then(r=>setSummary(r.data)).catch(()=>{})},[]);
  const cards=[
    ["Submitted tasks",summary.submitted_tasks||0,Boxes],
    ["Allocated tasks",summary.allocated_tasks||0,Gauge],
    ["Pending tasks",summary.pending_tasks||0,ShieldCheck],
    ["Own reports",summary.own_reports||0,FileChartColumn],
  ];
  return <>
    <div className="page-title"><div><h1>User Dashboard</h1><p>Your tasks, permitted network statistics, and reports</p></div></div>
    <div className="stats">{cards.map(([label,value,Icon]:any)=><div className="stat card" key={label}><div className="stat-icon"><Icon size={20}/></div><div><span>{label}</span><strong>{value}</strong></div></div>)}</div>
    <div className="grid two">
      <section className="card chart-card"><h2>Permitted network performance</h2><p>Average latency: <strong>{summary.average_latency||0} ms</strong></p><p>Packet loss: <strong>{summary.packet_loss||0}%</strong></p></section>
      <section className="card chart-card"><h2>Account scope</h2><p>You can submit tasks and view only records associated with your account.</p></section>
    </div>
  </>;
}
