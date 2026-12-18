import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";
import { ChevronLeft, ChevronRight, Palette, X } from "lucide-react";

export function BentoGrid({children}: {children: React.ReactNode}) {
  const reduced=useReducedMotion();
  return <motion.div className="bento-grid" initial="hidden" animate="show"
    variants={{hidden:{},show:{transition:{staggerChildren:reduced?0:0.045}}}}>
    {children}
  </motion.div>;
}

export function BentoTile({children,className="",layoutId,onClick}: {children:React.ReactNode,className?:string,layoutId?:string,onClick?:()=>void}) {
  const reduced=useReducedMotion();
  return <motion.section layoutId={layoutId} className={`bento-tile card ${className}`}
    onClick={onClick}
    variants={{hidden:{opacity:0,scale:0.96,y:8},show:{opacity:1,scale:1,y:0,transition:{duration:reduced?0:0.32,ease:"easeOut"}}}}
    whileHover={reduced?undefined:{y:-3}}
    transition={{type:"spring",stiffness:400,damping:30}}>
    {children}
  </motion.section>;
}

export function BentoExpand({tile,layoutId,onClose,children}: {tile:React.ReactNode,layoutId:string,onClose:()=>void,children:React.ReactNode}) {
  const reduced=useReducedMotion();
  return <AnimatePresence>
    <motion.div className="bento-overlay" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
      <motion.section layoutId={layoutId} className="bento-expanded card"
        transition={reduced?{duration:0}:{type:"spring",stiffness:260,damping:28}}>
        <button className="icon-close" onClick={onClose} aria-label="Close details"><X/></button>
        {tile}
        <div className="bento-expanded-detail">{children}</div>
      </motion.section>
    </motion.div>
  </AnimatePresence>;
}

export function ProgressBar({label,value,totalLabel}: {label:string,value:number,totalLabel?:string}) {
  const reduced=useReducedMotion();
  const safe=Math.max(0,Math.min(100,value));
  return <div className="progress-block">
    <div className="progress-label"><span>{label}</span><strong>{safe}%</strong></div>
    <div className="progress-track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={safe}>
      <motion.div className="progress-fill" initial={{width:"0%"}} animate={{width:`${safe}%`}}
        transition={reduced?{duration:0}:{duration:.75,ease:"easeOut"}}/>
    </div>
    {totalLabel&&<small>{totalLabel}</small>}
  </div>;
}

export function PriorityPill({priority,onChange,disabled=false}: {priority:number,onChange:(priority:number)=>void,disabled?:boolean}) {
  const reduced=useReducedMotion();
  const value=priority>=5?"High":priority>=3?"Medium":"Low";
  function cycle(){if(disabled)return;onChange(value==="Low"?3:value==="Medium"?5:1);}
  return <motion.button type="button" className={`priority-pill priority-${value.toLowerCase()}`} onClick={cycle}
    disabled={disabled} layout
    whileTap={reduced?undefined:{scale:.96}}
    transition={reduced?{duration:0}:{type:"spring",stiffness:400,damping:30}}>
    {value}
  </motion.button>;
}

export function CalendarGrid({activities=[]}:{activities?:any[]}) {
  const reduced=useReducedMotion();
  const [month,setMonth]=useState(()=>new Date());
  const [selected,setSelected]=useState(new Date().getDate());
  const [direction,setDirection]=useState(1);
  const year=month.getFullYear(), monthIndex=month.getMonth();
  const first=new Date(year,monthIndex,1).getDay();
  const days=new Date(year,monthIndex+1,0).getDate();
  const cells=Array.from({length:first+days},(_,i)=>i<first?null:i-first+1);
  function move(delta:number){
    setDirection(delta); setMonth(new Date(year,monthIndex+delta,1)); setSelected(1);
  }
  const relevant=activities.filter(a=>{
    const d=new Date(a.created_at||a.time||Date.now());
    return d.getFullYear()===year&&d.getMonth()===monthIndex&&d.getDate()===selected;
  });
  return <div className="workspace-calendar card">
    <div className="calendar-head"><button onClick={()=>move(-1)} aria-label="Previous month"><ChevronLeft/></button>
      <strong>{month.toLocaleString(undefined,{month:"long",year:"numeric"})}</strong>
      <button onClick={()=>move(1)} aria-label="Next month"><ChevronRight/></button></div>
    <div className="calendar-viewport">
      <motion.div className="calendar-grid" key={`${year}-${monthIndex}`}
        initial={{x:reduced?0:direction*100,opacity:0}} animate={{x:0,opacity:1}}
        transition={reduced?{duration:0}:{duration:.28,ease:"easeOut"}}>
        {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><span className="weekday" key={d}>{d}</span>)}
        {cells.map((day,i)=>day?<button key={day} className={day===selected?"selected":""} onClick={()=>setSelected(day)}>
          {day===selected&&<motion.span layoutId="active-day-ring" className="day-ring" transition={reduced?{duration:0}:{type:"spring",stiffness:400,damping:30}}/>}<span>{day}</span>
        </button>:<span key={`blank-${i}`}/>)}
      </motion.div>
    </div>
    <div className="calendar-events"><strong>{selected}</strong> <span>{relevant.length} activity item(s)</span></div>
  </div>;
}

export function AvatarStack({users}:{users:{name:string,email?:string,role?:string}[]}) {
  const [hover,setHover]=useState(false);
  const visible=users.slice(0,5);
  return <div className="avatar-stack" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}
    onFocus={()=>setHover(true)} onBlur={()=>setHover(false)}>
    {visible.map((u,i)=><motion.div key={u.name+i} className="team-avatar" animate={{x:hover?(i*44):-(i*10)}} transition={{type:"spring",stiffness:400,damping:30}}>
      <span>{u.name?.charAt(0)?.toUpperCase()||"U"}</span><div className="avatar-tooltip"><strong>{u.name}</strong>{u.role&&<small>{u.role}</small>}</div>
    </motion.div>)}
  </div>;
}

export function ThemeSelector() {
  const themes=[
    {id:"blue",name:"Ocean",accent:"#2563eb",wash:"#eff6ff"},
    {id:"violet",name:"Fernly",accent:"#7c3aed",wash:"#f5f3ff"},
    {id:"emerald",name:"Meadow",accent:"#059669",wash:"#ecfdf5"},
  ];
  const [theme,setTheme]=useState(()=>localStorage.getItem("workspace_theme")||"blue");
  useEffect(()=>{
    const current=themes.find(t=>t.id===theme)||themes[0];
    document.documentElement.style.setProperty("--accent",current.accent);
    document.documentElement.style.setProperty("--accent-wash",current.wash);
    localStorage.setItem("workspace_theme",theme);
  },[theme]);
  return <div className="theme-selector"><Palette size={16}/>{themes.map(t=><button key={t.id} title={t.name}
    aria-label={`${t.name} theme`} className={theme===t.id?"selected":""} style={{background:t.accent}}
    onClick={()=>setTheme(t.id)}/>)}</div>;
}

export function KanbanBoard({tasks,onStatusChange,onPriorityChange,role,renderPriority=true}: {
  tasks:any[]; onStatusChange:(taskId:number,status:string)=>void;
  onPriorityChange:(taskId:number,priority:number)=>void; role:string; renderPriority?:boolean;
}) {
  const reduced=useReducedMotion();
  const [dragged,setDragged]=useState<number|null>(null);
  const columns=[
    ["PENDING","Pending"],["ASSIGNED","Assigned"],["PROCESSING","Processing"],["COMPLETED","Completed"],["WAITING","Waiting"],["FAILED","Failed"],
  ] as const;
  return <div className="kanban-board">
    {columns.map(([status,label])=>{
      const items=tasks.filter(t=>status==="PENDING"?t.status==="PENDING":t.status===status);
      return <section className="kanban-column" key={status} onDragOver={e=>e.preventDefault()}
        onDrop={e=>{e.preventDefault(); const id=dragged||Number(e.dataTransfer.getData("text/plain"));if(id)onStatusChange(id,status);setDragged(null);}}>
        <div className="kanban-head"><strong>{label}</strong><span>{items.length}</span></div>
        <AnimatePresence>
          {items.map((task,i)=><motion.article key={task.id} layout draggable
            onDragStart={(e:any)=>{setDragged(task.id);if(e?.dataTransfer)e.dataTransfer.setData("text/plain",String(task.id));}}
            onDragEnd={()=>setDragged(null)}
            initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,scale:.96}}
            whileDrag={reduced?undefined:{rotate:2,scale:1.03,boxShadow:"0 18px 35px rgba(15,23,42,.22)",zIndex:20}}
            transition={reduced?{duration:0}:{type:"spring",stiffness:400,damping:30}}
            className="kanban-card">
            <strong>{task.title}</strong><small>#{task.id} · {task.task_type}</small>
            {renderPriority&&<PriorityPill priority={task.priority||1} disabled={false} onChange={p=>onPriorityChange(task.id,p)}/>}
          </motion.article>)}
        </AnimatePresence>
      </section>;
    })}
  </div>;
}
