import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Activity, LayoutDashboard, Network, Server, Settings, Sparkles } from "lucide-react";

export function SplashCurtain({children}:{children:React.ReactNode}) {
  const reduced=useReducedMotion();
  const [visible,setVisible]=useState(()=>sessionStorage.getItem("mec_splash_seen")!="1");
  useEffect(()=>{
    if(!visible)return;
    const timer=setTimeout(()=>{sessionStorage.setItem("mec_splash_seen","1");setVisible(false)},reduced?100:1100);
    return()=>clearTimeout(timer);
  },[visible,reduced]);
  return <>
    <AnimatePresence>
      {visible&&<motion.div className="splash-curtain"
        initial={{y:"0%"}} animate={{y:"0%"}} exit={{y:"-100%",transition:{duration:reduced?0:.72,ease:[.76,0,.24,1]}}}>
        <motion.div className="splash-mark" initial={{opacity:0,scale:.82}}
          animate={{opacity:1,scale:1,transition:{duration:reduced?0:.55}}}>
          <Server/><strong>MEC</strong><span>Operations Center</span>
        </motion.div>
      </motion.div>}
    </AnimatePresence>
    {children}
  </>;
}

export function GlassDock({role}:{role:"admin"|"user"}) {
  const location=useLocation();
  const dockRef=useRef<HTMLDivElement|null>(null);
  const [scales,setScales]=useState<number[]>([]);
  const dock=role==="admin"?[
    ["dashboard","Dashboard",LayoutDashboard],["nodes","Nodes",Server],
    ["tasks","Tasks",Network],["monitoring","Monitor",Activity],
    ["assistant","AI",Sparkles],
  ]:[
    ["dashboard","Dashboard",LayoutDashboard],["nodes","Nodes",Server],
    ["tasks","Tasks",Network],["monitoring","Monitor",Activity],
    ["profile","Profile",Settings],
  ];
  function magnify(event:React.MouseEvent<HTMLDivElement>) {
    if(!dockRef.current)return;
    const icons=dockRef.current.querySelectorAll("a");
    setScales(Array.from(icons).map(icon=>{
      const box=icon.getBoundingClientRect();
      const distance=Math.abs(event.clientX-(box.left+box.width/2));
      return Math.max(1,1.18-(distance/230));
    }));
  }
  function reset(){setScales([]);}
  return <nav ref={dockRef} className="glass-dock" aria-label="Mobile quick navigation"
    onMouseMove={magnify} onMouseLeave={reset}>
    {dock.map(([key,label,Icon]:any)=>{
      const prefix=role==="admin"?"/admin":"/user";
      const active=location.pathname===`${prefix}/${key}`;
      const index=dock.findIndex(item=>item[0]===key);
      return <Link key={key} to={`${prefix}/${key}`} className={active?"active":""} aria-label={label}
        style={{transform:scales[index]&&scales[index]>1.02?`scale(${scales[index]}) translateY(-4px)`:undefined}}>
        <Icon/><span>{label}</span>
      </Link>;
    })}
  </nav>;
}

export function SyncPill(){
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>{
    const timer=setInterval(()=>setExpanded(true),7000);
    return()=>clearInterval(timer);
  },[]);
  return <motion.button className={`sync-pill ${expanded?"expanded":""}`} type="button"
    onClick={()=>setExpanded(v=>!v)} onMouseLeave={()=>setExpanded(false)}
    animate={{scale:expanded?1:1}} transition={{type:"spring",stiffness:420,damping:28}}>
    <span className="sync-dot"/><strong>Live</strong>
    <AnimatePresence>{expanded&&<motion.span className="sync-detail"
      initial={{opacity:0,width:0}} animate={{opacity:1,width:"auto"}} exit={{opacity:0,width:0}}>
      synchronized
    </motion.span>}</AnimatePresence>
  </motion.button>;
}

export function GlassProfileMorph({children}:{children:React.ReactNode}) {
  const location=useLocation();
  const reduced=useReducedMotion();
  return <motion.div key={location.pathname}
    initial={reduced?false:{opacity:.01,x:location.pathname.includes("profile")?18:-18}}
    animate={{opacity:1,x:0}} exit={{opacity:0,x:location.pathname.includes("profile")?-18:18}}
    transition={{duration:reduced?0:.32,ease:"easeOut"}}>
    {children}
  </motion.div>;
}

export function ParallaxOrbs(){
  const [offset,setOffset]=useState({x:0,y:0});
  const reduced=useReducedMotion();
  useEffect(()=>{
    if(reduced)return;
    function move(event:MouseEvent){
      setOffset({x:(event.clientX/window.innerWidth-.5)*10,y:(event.clientY/window.innerHeight-.5)*10});
    }
    window.addEventListener("mousemove",move);
    return()=>window.removeEventListener("mousemove",move);
  },[reduced]);
  return <div className="parallax-orbs" aria-hidden="true">
    <motion.i animate={{x:offset.x,y:offset.y}} transition={{type:"spring",stiffness:35,damping:18}}/>
    <motion.i animate={{x:-offset.x*.7,y:-offset.y*.7}} transition={{type:"spring",stiffness:35,damping:18}}/>
  </div>;
}
