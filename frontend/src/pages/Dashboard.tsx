import { useEffect, useState } from "react";
import { Activity, Cpu, Gauge, RadioTower, ShieldAlert, Zap } from "lucide-react";
import { RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,Tooltip,ResponsiveContainer,PieChart,Pie,Cell,Treemap,RadialBarChart,RadialBar } from "recharts";
import { api } from "../services/api";
import { CalendarGrid, ProgressBar } from "../components/WorkspaceMotion";
import { ChartCard, MetricCard, PageHeader, MEC_CHART_COLORS, NodeMap, EmptyState } from "../components/DesignSystem";

export default function Dashboard(){
 const [summary,setSummary]=useState<any>({});
 const [analytics,setAnalytics]=useState<any>({traffic:[],latency_by_node:[]});
 const [tasks,setTasks]=useState<any[]>([]);
 const [events,setEvents]=useState<any[]>([]);
 const [nodes,setNodes]=useState<any[]>([]);
 async function load(){
  const [a,b,d,e,n]=await Promise.all([
   api.get("/api/dashboard/summary"),api.get("/api/dashboard/analytics"),
   api.get("/api/tasks"),api.get("/api/security/events"),api.get("/api/nodes"),
  ]);
  setSummary(a.data);setAnalytics(b.data);setTasks(d.data);setEvents(e.data);setNodes(n.data);
 }
 useEffect(()=>{load();const id=setInterval(load,5000);return()=>clearInterval(id)},[]);
 const cards=[
  {label:"Total nodes",value:summary.total_nodes||0,Icon:RadioTower,detail:"Managed edge infrastructure"},
  {label:"Online nodes",value:summary.online_nodes||0,Icon:Activity,detail:"Nodes currently available"},
  {label:"Average latency",value:`${summary.average_latency||0} ms`,Icon:Gauge,detail:"Latest simulated network average"},
  {label:"Total tasks",value:summary.processed_tasks||0,Icon:Zap,detail:"Tasks in the operations database"},
  {label:"Throughput",value:`${Number(summary.network_throughput||0).toFixed(2)} Mbps`,Icon:Cpu,detail:"Combined simulated incoming and outgoing traffic"},
  {label:"Security alerts",value:summary.active_alerts||0,Icon:ShieldAlert,detail:"Open rule-based security events"},
 ];
 const completed=tasks.filter(t=>t.status==="COMPLETED").length;
 const progress=tasks.length?Math.round(completed/tasks.length*100):0;
 const taskStatus=[
  {name:"Assigned",value:tasks.filter(t=>t.status==="ASSIGNED").length},
  {name:"Processing",value:tasks.filter(t=>t.status==="PROCESSING").length},
  {name:"Completed",value:completed},
  {name:"Waiting",value:tasks.filter(t=>t.status==="WAITING").length},
  {name:"Failed",value:tasks.filter(t=>t.status==="FAILED").length},
 ].filter(item=>item.value>0);
 const nodeProfile=nodes.map((node:any)=>({name:node.name,cpu:Number(node.cpu_utilization)||0,memory:Number(node.memory_utilization)||0}));
 const nodeLoad=nodes.map((node:any)=>({name:node.name,size:(Number(node.cpu_utilization)||0)+(Number(node.memory_utilization)||0)})).filter((node:any)=>node.size>0);
 const latestTraffic=analytics.traffic?.[analytics.traffic.length-1];
 const nodeAvailability=[
  {name:"Online",value:summary.online_nodes||0},{name:"Offline",value:summary.offline_nodes||0},
 ].filter(item=>item.value>0);
 return <>
 <PageHeader title="Operations Dashboard" description="Real-time simulated mobile edge network" actions={<button className="secondary" onClick={load}>Refresh</button>}/>
 <div className="metric-grid">
  {cards.map(card=>{
   const tone = card.label.includes("alert") ? "red" : card.label.includes("latency") ? "amber" : card.label.includes("nodes") ? "green" : "blue";
   return <MetricCard key={card.label} icon={card.Icon} label={card.label} value={card.value} detail={card.detail} tone={tone as "red"|"amber"|"green"|"blue"} />;
  })}
 </div>
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Node resource radar" subtitle="Reported CPU and memory utilization">
   {nodeProfile.length===0?<EmptyState title="No node data" description="Resource profiles will appear when edge nodes are available."/>:
   <ResponsiveContainer width="100%" height={260}>
    <RadarChart data={nodeProfile}>
     <PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis angle={30} domain={[0,100]}/>
     <Radar name="CPU" dataKey="cpu" stroke={MEC_CHART_COLORS[0]} fill={MEC_CHART_COLORS[0]} fillOpacity={.30}/>
     <Radar name="Memory" dataKey="memory" stroke={MEC_CHART_COLORS[1]} fill={MEC_CHART_COLORS[1]} fillOpacity={.2}/><Tooltip/>
    </RadarChart>
   </ResponsiveContainer>}
  </ChartCard>
  <ChartCard title="Node utilization treemap" subtitle="Combined reported CPU and memory load">
   {nodeLoad.length===0?<EmptyState title="No utilization data" description="The treemap will appear when nodes report resource usage."/>:
   <ResponsiveContainer width="100%" height={260}>
    <Treemap data={nodeLoad} dataKey="size" stroke="#FFFFFF" fill={MEC_CHART_COLORS[0]}><Tooltip/></Treemap>
   </ResponsiveContainer>}
  </ChartCard>
 </div>
  <div className="chart-grid chart-grid-3">
   <ChartCard title="Task lifecycle" subtitle="Status distribution">
    {taskStatus.length===0?<EmptyState title="No task data" description="Task status distribution will appear after tasks are submitted."/>:
    <ResponsiveContainer width="100%" height={240}>
     <PieChart><Pie data={taskStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={3}
       label={({name,value})=>`${name}: ${value}`}>
       {taskStatus.map((_,i)=><Cell key={i} fill={MEC_CHART_COLORS[i%MEC_CHART_COLORS.length]}/>)}
     </Pie><Tooltip/></PieChart>
    </ResponsiveContainer>}
   </ChartCard>
   <ChartCard title="Node availability" subtitle="Online nodes as a share of registered nodes">
     {summary.total_nodes===0?<EmptyState title="No nodes registered" description="Availability will appear when edge nodes are registered."/>:<ResponsiveContainer width="100%" height={240}>
     <RadialBarChart cx="50%" cy="55%" innerRadius="65%" outerRadius="100%" data={[{name:"Availability",value:summary.total_nodes?Math.round((summary.online_nodes/summary.total_nodes)*100):0,fill:MEC_CHART_COLORS[0]}]} startAngle={210} endAngle={-30}>
      <RadialBar dataKey="value" background={{fill:"#F5F0FA"}}/><Tooltip/>
     </RadialBarChart>
     </ResponsiveContainer>}
   </ChartCard>
    <ChartCard title="Online/offline split" subtitle="Current registered node states">
     {nodeAvailability.length===0?<EmptyState title="No node data" description="Node states will appear when edge nodes are registered."/>:<ResponsiveContainer width="100%" height={240}>
      <PieChart><Pie data={nodeAvailability} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={4}>
        {nodeAvailability.map((node,i)=><Cell key={node.name} fill={node.name==="Offline"?"#B42332":MEC_CHART_COLORS[i]}/>)}
     </Pie><Tooltip/></PieChart>
     </ResponsiveContainer>}
   </ChartCard>
  </div>
 <div className="chart-grid chart-grid-2">
  <ChartCard title="Geographic edge node map" subtitle="Registered node coordinates and live status">
   <NodeMap nodes={nodes}/>
  </ChartCard>
  <ChartCard title="Network activity" subtitle="Latest aggregate telemetry">
   <div className="network-values"><div><span>Incoming traffic</span><strong>{Number(latestTraffic?.incoming||0).toFixed(2)} Mbps</strong></div><div><span>Outgoing traffic</span><strong>{Number(latestTraffic?.outgoing||0).toFixed(2)} Mbps</strong></div><div><span>Average latency</span><strong>{Number(summary.average_latency||0).toFixed(2)} ms</strong></div><div><span>Active alerts</span><strong>{summary.active_alerts ?? 0}</strong></div></div>
  </ChartCard>
 </div>
 <div className="dashboard-bottom-grid">
  <ChartCard title="Task progress" subtitle="Completed tasks"><ProgressBar label="Completed" value={progress} totalLabel={`${completed} of ${tasks.length} tasks completed`}/></ChartCard>
  <CalendarGrid activities={[...tasks.map(t=>({created_at:t.created_at})),...events.map(e=>({created_at:e.created_at}))]}/>
 </div>
 </>;
}
