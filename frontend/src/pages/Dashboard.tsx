import { useEffect, useRef, useState } from "react";
import { Activity, Cpu, Gauge, RadioTower, ShieldAlert, Zap } from "lucide-react";
import { RadarChart,PolarGrid,PolarAngleAxis,PolarRadiusAxis,Radar,Tooltip,ResponsiveContainer,Treemap,Legend } from "recharts";
import { getFresh } from "../services/api";
import { apiErrorMessage } from "../services/errors";
import { CalendarGrid, ProgressBar } from "../components/WorkspaceMotion";
import { ChartCard, MetricCard, PageHeader, MEC_CHART_COLORS, NodeMap, EmptyState, DonutChart, RadialGauge, SUCCESS_BANDS } from "../components/DesignSystem";

export default function Dashboard(){
 const [summary,setSummary]=useState<any>({});
 const [analytics,setAnalytics]=useState<any>({traffic:[],latency_by_node:[]});
 const [tasks,setTasks]=useState<any[]>([]);
 const [events,setEvents]=useState<any[]>([]);
 const [nodes,setNodes]=useState<any[]>([]);
 const [initialLoading,setInitialLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [error,setError]=useState("");
 const controllerRef=useRef<AbortController|null>(null);
 async function load(){
  controllerRef.current?.abort();
  const controller=new AbortController();
  controllerRef.current=controller;
  setRefreshing(true);
  try{
   const [a,b,d,e,n]=await Promise.all([
    getFresh("/api/dashboard/summary",{signal:controller.signal}),getFresh("/api/dashboard/analytics",{signal:controller.signal}),
    getFresh("/api/tasks",{signal:controller.signal}),getFresh("/api/security/events",{signal:controller.signal}),getFresh("/api/nodes",{signal:controller.signal}),
   ]);
   if(controller.signal.aborted)return;
   setSummary(a.data);setAnalytics(b.data);setTasks(d.data);setEvents(e.data);setNodes(n.data);setError("");
  }catch(reason){if(!controller.signal.aborted)setError(apiErrorMessage(reason,"Could not refresh dashboard data."))}
  finally{if(!controller.signal.aborted){setRefreshing(false);setInitialLoading(false)}}
 }
 useEffect(()=>{load();return()=>controllerRef.current?.abort()},[]);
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
 const totalNodes=Number(summary.total_nodes)||0;
 const onlineNodes=Number(summary.online_nodes)||0;
 const taskStatus=[
  {name:"Assigned",value:tasks.filter(t=>t.status==="ASSIGNED").length},
  {name:"Processing",value:tasks.filter(t=>t.status==="PROCESSING").length},
  {name:"Completed",value:completed},
  {name:"Waiting",value:tasks.filter(t=>t.status==="WAITING").length},
  {name:"Failed",value:tasks.filter(t=>t.status==="FAILED").length},
 ].filter(item=>item.value>0).map(item=>({...item,color:item.name==="Failed"?"#B42332":item.name==="Completed"?"#4D8A68":undefined}));
 const nodeProfile=nodes.map((node:any)=>({name:node.name,cpu:Number(node.cpu_utilization)||0,memory:Number(node.memory_utilization)||0}));
 const nodeLoad=nodes.map((node:any)=>({name:node.name,size:(Number(node.cpu_utilization)||0)+(Number(node.memory_utilization)||0)})).filter((node:any)=>node.size>0);
 const latestTraffic=analytics.traffic?.[analytics.traffic.length-1];
 const nodeAvailability=[
  {name:"Online",value:onlineNodes},{name:"Offline",value:Number(summary.offline_nodes)||0},
 ].filter(item=>item.value>0);
 return <>
 <PageHeader title="Operations Dashboard" description="Real-time simulated mobile edge network" actions={<button className="secondary" onClick={load} disabled={refreshing}>{refreshing?"Refreshing...":"Refresh"}</button>}/>
 {error&&<div className="alert error" role="alert">{error}</div>}
 {initialLoading&&<div className="card settings-card" role="status">Loading dashboard data...</div>}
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
     <PolarGrid/><PolarAngleAxis dataKey="name"/><PolarRadiusAxis angle={30} domain={[0,100]} tickFormatter={value=>`${value}%`}/>
     <Radar name="CPU" dataKey="cpu" stroke={MEC_CHART_COLORS[0]} fill={MEC_CHART_COLORS[0]} fillOpacity={.30}/>
     <Radar name="Memory" dataKey="memory" stroke={MEC_CHART_COLORS[1]} fill={MEC_CHART_COLORS[1]} fillOpacity={.2}/>
     <Tooltip formatter={value=>[`${Number(value).toFixed(1)}%`]}/><Legend/>
    </RadarChart>
   </ResponsiveContainer>}
  </ChartCard>
  <ChartCard title="Node utilization treemap" subtitle="Combined reported CPU and memory load">
   {nodeLoad.length===0?<EmptyState title="No utilization data" description="The treemap will appear when nodes report resource usage."/>:
   <ResponsiveContainer width="100%" height={260}>
    <Treemap data={nodeLoad} dataKey="size" stroke="#FFFFFF" fill={MEC_CHART_COLORS[0]}><Tooltip formatter={value=>[`${Number(value).toFixed(1)}% combined load`,"CPU + memory"]}/></Treemap>
   </ResponsiveContainer>}
  </ChartCard>
 </div>
  <div className="chart-grid chart-grid-3">
   <ChartCard title="Task lifecycle" subtitle="Status distribution">
    {taskStatus.length===0?<EmptyState title="No task data" description="Task status distribution will appear after tasks are submitted."/>:
    <DonutChart data={taskStatus} totalLabel="Tasks"/>}
   </ChartCard>
   <ChartCard title="Node availability" subtitle="Online nodes as a share of registered nodes">
     {totalNodes===0?<EmptyState title="No nodes registered" description="Availability will appear when edge nodes are registered."/>:
      <RadialGauge label="Online node availability" value={Math.round((onlineNodes/totalNodes)*100)} bands={SUCCESS_BANDS}/>}
   </ChartCard>
    <ChartCard title="Online/offline split" subtitle="Current registered node states">
     {nodeAvailability.length===0?<EmptyState title="No node data" description="Node states will appear when edge nodes are registered."/>:
      <DonutChart data={nodeAvailability.map(item=>({...item,color:item.name==="Offline"?"#B42332":MEC_CHART_COLORS[0]}))} totalLabel="Nodes"/>}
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
