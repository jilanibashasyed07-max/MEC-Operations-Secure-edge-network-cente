import { LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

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

export type DonutDatum = {name:string;value:number;color?:string;detail?:string};

export function DonutChart({data,totalLabel="Total",unit="",height=184}:{data:DonutDatum[];totalLabel?:string;unit?:string;height?:number}) {
  const total=data.reduce((sum,item)=>sum+item.value,0);
  const valueLabel=(value:number)=>`${value.toLocaleString()}${unit}`;
  return <div className="donut-chart">
    <div className="donut-plot" style={{height}} role="img" aria-label={`${totalLabel}: ${valueLabel(total)}`}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="64%" outerRadius="88%" paddingAngle={3} stroke="#FFFFFF" strokeWidth={2}>
            {data.map((item,index)=><Cell key={item.name} fill={item.color||MEC_CHART_COLORS[index%MEC_CHART_COLORS.length]}/>)}
          </Pie>
          <Tooltip formatter={(value,name)=>{
            const count=Number(value);
            const percentage=total?Math.round(count/total*100):0;
            return [`${valueLabel(count)} · ${percentage}%`,String(name)];
          }}/>
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-center"><small>{totalLabel}</small><strong>{valueLabel(total)}</strong></div>
    </div>
    <ul className="donut-legend" aria-label={`${totalLabel} categories`}>
      {data.map((item,index)=>{
        const percentage=total?Math.round(item.value/total*100):0;
        return <li key={item.name}>
          <i style={{background:item.color||MEC_CHART_COLORS[index%MEC_CHART_COLORS.length]}}/>
          <span title={item.detail}>{item.name}{item.detail&&<small>{item.detail}</small>}</span><strong>{valueLabel(item.value)}</strong><small>{percentage}%</small>
        </li>;
      })}
    </ul>
  </div>;
}

export type GaugeBand = {label:string;max:number;color:string};

export const UTILIZATION_BANDS:GaugeBand[]=[
  {label:"Low",max:30,color:"#78AEB8"},
  {label:"Normal",max:70,color:"#4D8A68"},
  {label:"High",max:90,color:"#B77935"},
  {label:"Critical",max:100,color:"#B42332"},
];

export const SUCCESS_BANDS:GaugeBand[]=[
  {label:"Critical",max:50,color:"#B42332"},
  {label:"Low",max:70,color:"#B77935"},
  {label:"Normal",max:90,color:"#8066A8"},
  {label:"High",max:100,color:"#4D8A68"},
];

export function GaugeScale({bands=UTILIZATION_BANDS,min=0,max=100,unit="%"}:{bands?:GaugeBand[];min?:number;max?:number;unit?:string}) {
  let lower=min;
  return <div className="gauge-scale" aria-label="Gauge thresholds">
    {bands.map(band=>{
      const upper=Math.min(max,band.max);
      const label=`${band.label} ${lower}${unit}–${upper}${unit}`;
      lower=band.max;
      return <span key={band.label} title={label}><i style={{background:band.color}}/>{band.label}<small>{upper}{unit}</small></span>;
    })}
  </div>;
}

export function RadialGauge({label,value,min=0,max=100,unit="%",bands=UTILIZATION_BANDS,showScale=true}:{label:string;value:number;min?:number;max?:number;unit?:string;bands?:GaugeBand[];showScale?:boolean}) {
  const safeValue=Number.isFinite(value)?Math.min(max,Math.max(min,value)):min;
  const percentage=max>min?((safeValue-min)/(max-min))*100:0;
  const band=bands.find(item=>safeValue<=item.max)||bands[bands.length-1];
  const displayValue=Number.isInteger(safeValue)?safeValue:safeValue.toFixed(1);
  return <div className="radial-gauge" role="meter" aria-label={`${label}: ${displayValue}${unit}, ${band?.label||"Unknown"}`} aria-valuemin={min} aria-valuemax={max} aria-valuenow={safeValue}>
    <svg className="gauge-dial" viewBox="0 0 120 110" aria-hidden="true">
      <path d="M29 87 A44 44 0 1 1 91 87" pathLength="100" className="gauge-track"/>
      <path d="M29 87 A44 44 0 1 1 91 87" pathLength="100" className="gauge-value" stroke={band?.color||"#B298E7"} strokeDasharray={`${percentage} 100`}/>
      <text x="60" y="61" className="gauge-number">{displayValue}{unit}</text>
      <text x="16" y="104" className="gauge-bound">{min}{unit}</text>
      <text x="104" y="104" className="gauge-bound" textAnchor="end">{max}{unit}</text>
    </svg>
    <div className="gauge-caption"><span>{label}</span><strong style={{color:band?.color||"#6E6379"}}>{band?.label||"Unknown"}</strong></div>
    <div className="gauge-range">Minimum {min}{unit}<span>Maximum {max}{unit}</span></div>
    {showScale&&<GaugeScale bands={bands} min={min} max={max} unit={unit}/>}
  </div>;
}

export function Heatmap({rows,columns=[]}:{rows:{label:string;values:number[];unit?:string}[];columns?:string[]}) {
  const allValues=rows.flatMap(row=>row.values);
  const maximum=Math.max(1,...allValues);
  const columnLabels=columns.length?columns:rows[0]?.values.map((_,index)=>`Sample ${index+1}`)||[];
  return <div className="power-heatmap">
    <div className="heatmap-sample-head"><span/><div>{columnLabels.map((label,index)=><small key={`${label}-${index}`} title={label}>{label}</small>)}</div></div>
    {rows.map(row=>{
      const rowMin=row.values.length?Math.min(...row.values):0;
      const rowMax=row.values.length?Math.max(...row.values):0;
      const rowAverage=row.values.length?row.values.reduce((sum,value)=>sum+value,0)/row.values.length:0;
      const unit=row.unit||"";
      return <div className="heatmap-row" key={row.label}>
        <div className="heatmap-row-label"><strong>{row.label}</strong><small>Min {rowMin.toFixed(1)}{unit} · Avg {rowAverage.toFixed(1)}{unit} · Max {rowMax.toFixed(1)}{unit}</small></div>
        <div>{row.values.map((value,index)=>{
          const intensity=Math.max(.12,Math.min(.9,value/maximum));
          const sample=columnLabels[index]||`Sample ${index+1}`;
          return <span key={`${row.label}-${index}`} title={`${row.label}: ${value}${unit} · ${sample}`} aria-label={`${row.label}: ${value}${unit} · ${sample}`} style={{background:`rgba(178,152,231,${intensity})`}}>{Number.isInteger(value)?value:value.toFixed(1)}</span>;
        })}</div>
      </div>;
    })}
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

export function Waterfall({items,unit=""}:{items:{label:string;value:number}[];unit?:string}) {
  const maximum=Math.max(1,...items.map(item=>Math.abs(item.value)));
  const values=items.map(item=>item.value);
  const average=values.length?values.reduce((sum,value)=>sum+value,0)/values.length:0;
  return <>
    <div className="power-waterfall">
      {items.map(item=><div key={item.label} title={`${item.label}: ${item.value}${unit}`}>
        <span>{item.label}</span><i style={{height:`${Math.max(8,Math.abs(item.value)/maximum*100)}%`,
          background:item.value>=0?"#B298E7":"#F5B8D5"}}/>
        <strong>{item.value>0?"+":""}{item.value}{unit}</strong>
      </div>)}
    </div>
    <div className="visual-summary"><span>Min <strong>{Math.min(0,...values)}{unit}</strong></span><span>Avg <strong>{average.toFixed(1)}{unit}</strong></span><span>Max <strong>{Math.max(0,...values)}{unit}</strong></span></div>
  </>;
}
