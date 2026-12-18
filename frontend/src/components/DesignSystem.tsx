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
