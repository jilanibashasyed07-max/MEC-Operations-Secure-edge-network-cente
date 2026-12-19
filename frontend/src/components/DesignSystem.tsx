import { LucideIcon } from "lucide-react";
import { motion } from "motion/react";

export function PageHeader({title,description,actions}: {title:string;description:string;actions?:React.ReactNode}) {
  return <div className="page-header"><div><h1>{title}</h1><p>{description}</p></div>{actions&&<div className="page-header-actions">{actions}</div>}</div>;
}

export function MetricCard({icon:Icon,label,value,tone="blue",detail}: {icon:LucideIcon;label:string;value:string|number;tone?:"blue"|"green"|"amber"|"red";detail?:string}) {
  return <motion.section className={`metric-card metric-${tone}`} whileHover={{y:-2}}><div className="metric-icon"><Icon size={20}/></div><div className="metric-copy"><span>{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</div></motion.section>;
}

export function ChartCard({title,subtitle,children,className=""}: {title:string;subtitle?:string;children:React.ReactNode;className?:string}) {
  return <section className={`chart-card card ${className}`}><div className="chart-heading"><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{children}</section>;
}

export function StatusBadge({status,children}: {status:string;children?:React.ReactNode}) {
  const value=(status||"").toLowerCase();
  const tone=value.includes("online")||value.includes("allocated")||value.includes("complete")||value.includes("recover")?"green":
    value.includes("wait")||value.includes("pending")||value.includes("busy")||value.includes("medium")?"amber":
    value.includes("fail")||value.includes("offline")||value.includes("high")||value.includes("critical")?"red":"blue";
  return <span className={`status-badge badge-${tone}`}>{children||status}</span>;
}

export function EmptyState({title,description}: {title:string;description:string}) {
  return <div className="empty-state"><h3>{title}</h3><p>{description}</p></div>;
}

export const MEC_CHART_COLORS = ["#B298E7", "#B8E3E9", "#F5B8D5", "#F9BEDD"];

export function ChartLegend({items}:{items:{label:string;color:string}[]}) {
  return <div className="chart-legend">{items.map(item=><span key={item.label}>
    <i style={{background:item.color}}/> {item.label}
  </span>)}</div>;
}

export function Heatmap({rows}:{rows:{label:string;values:number[];unit?:string}[]}) {
  return <div className="power-heatmap" role="img" aria-label="Activity heatmap">
    {rows.map(row=><div className="heatmap-row" key={row.label}>
      <strong>{row.label}</strong>
      <div>{row.values.map((value,i)=>{
        const maximum=Math.max(1,...row.values);
        const intensity=Math.max(.12,Math.min(.9,value/maximum));
        return <span key={i} title={`${value}${row.unit||""}`} style={{background:`rgba(178,152,231,${intensity})`}}>{value}</span>;
      })}</div>
    </div>)}
  </div>;
}

export function Timeline({items}:{items:{title:string;detail:string;status:string;time:string}[]}) {
  return <div className="power-timeline">
    {items.slice(0,12).map((item,i)=><div className="timeline-item" key={`${item.title}-${i}`}>
      <i/><div><strong>{item.title}</strong><span>{item.detail}</span><small>{item.time?new Date(item.time).toLocaleString():item.status}</small></div>
    </div>)}
  </div>;
}

export function NodeMap({nodes}:{nodes:{name:string;latitude?:number|null;longitude?:number|null;status:string;cpu_utilization?:number;memory_utilization?:number;latency_ms?:number}[]}) {
  const withLocation=nodes.filter(n=>n.latitude!=null&&n.longitude!=null);
  return <div className="power-node-map" role="img" aria-label="Edge node geographic map">
    <div className="map-grid"/>
    {withLocation.length===0&&<div className="map-empty">No nodes have registered geographic coordinates.</div>}
    {withLocation.map((node,i)=>{
      const left=15+((node.longitude||0)+180)%360/360*70;
      const top=15+(90-(node.latitude||0))/180*70;
      return <div className={`map-node ${node.status==="Online"?"healthy":"offline"}`}
        key={node.name} style={{left:`${left}%`,top:`${top}%`}}
        title={`${node.name} · ${node.status} · CPU ${node.cpu_utilization??0}% · memory ${node.memory_utilization??0}% · latency ${node.latency_ms??0} ms`}>
        <i/><span>{node.name}</span>
      </div>;
    })}
  </div>;
}

export function Waterfall({items}:{items:{label:string;value:number}[]}) {
  return <div className="power-waterfall">
    {items.map((item,i)=><div key={item.label}>
      <span>{item.label}</span><i style={{height:`${Math.max(8,Math.min(100,Math.abs(item.value)))}%`,
        background:item.value>=0?"#B298E7":"#F5B8D5"}}/>
      <strong>{item.value>0?"+":""}{item.value}</strong>
    </div>)}
  </div>;
}
