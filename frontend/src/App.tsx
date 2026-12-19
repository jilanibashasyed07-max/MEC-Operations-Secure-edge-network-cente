import { Navigate, Route, Routes, Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { LayoutDashboard, Network, Activity, Sparkles, Server, LogOut, ShieldCheck, UserRound, FileText, Users, Settings, RefreshCw, ChartBar, ChartNoAxesCombined, Menu, PanelLeftClose, PanelLeftOpen, FlaskConical } from "lucide-react";
import Login from "./pages/Login";
import Landing from "./pages/Landing";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import UserDashboard from "./pages/UserDashboard";
import Nodes from "./pages/Nodes";
import Tasks from "./pages/Tasks";
import Monitoring from "./pages/Monitoring";
import Security from "./pages/Security";
import Assistant from "./pages/Assistant";
import Reports from "./pages/Reports";
import Profile from "./pages/Profile";
import AdminUsers from "./pages/AdminUsers";
import AdminSettings from "./pages/AdminSettings";
import AdminAudit from "./pages/AdminAudit";
import FailoverManagement from "./pages/FailoverManagement";
import WhatIfSimulator from "./pages/WhatIfSimulator";
import PerformanceBenchmark from "./pages/PerformanceBenchmark";
import { GlassDock, GlassProfileMorph, ParallaxOrbs, SplashCurtain, SyncPill } from "./components/DashboardV22";
import UserSettings from "./pages/UserSettings";
import { api } from "./services/api";
import { apiErrorMessage } from "./services/errors";
import { applyUserPreferences } from "./services/preferences";

const adminNav = [
  ["/admin/dashboard", "Dashboard", LayoutDashboard],
  ["/admin/nodes", "Edge Nodes", Server],
  ["/admin/tasks", "Task Management", Network],
  ["/admin/monitoring", "Network Monitoring", ChartNoAxesCombined],
  ["/admin/security", "Security Center", ShieldCheck],
  ["/admin/failover", "Failover Management", RefreshCw],
  ["/admin/simulator", "What-If Simulator", FlaskConical],
  ["/admin/benchmark", "Performance Analytics", ChartBar],
  ["/admin/users", "User & Admin Management", Users],
  ["/admin/reports", "Reports", FileText],
  ["/admin/settings", "Settings", Settings],
];

const userNav = [
  ["/user/dashboard", "My Dashboard", LayoutDashboard],
  ["/user/nodes", "Edge Nodes", Server],
  ["/user/tasks", "My Tasks", Network],
  ["/user/monitoring", "Network Performance", ChartNoAxesCombined],
  ["/user/security", "Notifications", ShieldCheck],
  ["/user/assistant", "AI Assistant", Sparkles],
  ["/user/reports", "My Reports", FileText],
  ["/user/failover", "My Failovers", RefreshCw],
  ["/user/settings", "Settings", Settings],
];

function Layout({role}: {role:"admin"|"user"}) {
  const navigate=useNavigate();
  const location=useLocation();
  const [menu,setMenu]=useState(false);
  const [collapsed,setCollapsed]=useState(()=>localStorage.getItem("mec_sidebar_collapsed")==="true");
  const [user,setUser]=useState(JSON.parse(localStorage.getItem("mec_user")||"{}"));
  const nav=role==="admin"?adminNav:userNav;
  const [preferenceError,setPreferenceError]=useState("");
  useEffect(()=>{localStorage.setItem("mec_sidebar_collapsed",String(collapsed))},[collapsed]);
  useEffect(()=>{setMenu(false)},[location.pathname]);
  useEffect(()=>{
    const appearance=localStorage.getItem("mec_appearance");
    const compact=localStorage.getItem("mec_compact_layout");
    if(appearance==="pastel"||appearance==="high-contrast")document.documentElement.dataset.appearance=appearance;
    if(compact==="true"||compact==="false")document.documentElement.dataset.compact=compact;
  },[]);
  useEffect(()=>{
    const handleUserUpdate=(event:Event)=>{
      const updated=(event as CustomEvent).detail;
      if(updated)setUser(updated);
    };
    window.addEventListener("mec-user-updated",handleUserUpdate);
    return ()=>window.removeEventListener("mec-user-updated",handleUserUpdate);
  },[]);
  useEffect(()=>{
    let active=true;
    api.get("/api/auth/preferences")
      .then(({data})=>{if(active){applyUserPreferences(data);setPreferenceError("")}})
      .catch(error=>{if(active)setPreferenceError(apiErrorMessage(error,"Could not load appearance preferences."))});
    return ()=>{active=false};
  },[]);
  function logout(){localStorage.removeItem("mec_token");localStorage.removeItem("mec_user");localStorage.removeItem("mec_appearance");localStorage.removeItem("mec_compact_layout");navigate("/login");}
  return <div className={`app-shell glass-v22${collapsed?" sidebar-collapsed":""}`}>
    <ParallaxOrbs/>
    <aside className={`sidebar glass-sidebar${menu?" open":""}${collapsed?" collapsed":""}`} aria-label={`${role} navigation`}>
      <div className="brand"><Server/><div><strong>MEC</strong><span>{role==="admin"?"Administrator":"Operator"}</span></div></div>
      <nav>{nav.map(([path,label,Icon]:any)=><Link key={path} to={path} title={collapsed?label:undefined} aria-current={location.pathname===path?"page":undefined} className={location.pathname===path?"active":""} onClick={()=>setMenu(false)}><Icon size={18}/><span>{label}</span></Link>)}</nav>
      <div className="side-footer"><Link to={role==="admin"?"/admin/profile":"/user/profile"} title={collapsed?user.name||"Profile":undefined}><UserRound size={18}/><span>{user.name||"Operator"}</span></Link><button onClick={logout} title="Logout" aria-label="Logout"><LogOut size={18}/></button></div>
    </aside>
    <main>{menu&&<button className="mobile-backdrop" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
      <header className="topbar glass-topbar">
        <button className="sidebar-toggle" type="button" onClick={()=>setCollapsed(value=>!value)} aria-label={collapsed?"Expand sidebar":"Collapse sidebar"} aria-pressed={collapsed} title={collapsed?"Expand sidebar":"Collapse sidebar"}>{collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button>
        <button className="menu" type="button" onClick={()=>setMenu(value=>!value)} aria-label={menu?"Close navigation":"Open navigation"} aria-expanded={menu}><Menu size={19}/></button>
        <SyncPill/>
      </header>
      <div className="content"><GlassProfileMorph>
        {preferenceError&&<div className="alert error" role="alert">{preferenceError}</div>}
        <Routes>
        {role==="admin"?<>
          <Route path="/" element={<Navigate to="/admin/dashboard" replace/>}/>
          <Route path="/admin/dashboard" element={<Dashboard/>}/>
          <Route path="/admin/nodes" element={<Nodes/>}/>
          <Route path="/admin/tasks" element={<Tasks/>}/>
          <Route path="/admin/monitoring" element={<Monitoring/>}/>
          <Route path="/admin/security" element={<Security/>}/>
          <Route path="/admin/assistant" element={<Assistant/>}/>
          <Route path="/admin/reports" element={<Reports/>}/>
          <Route path="/admin/users" element={<AdminUsers/>}/>
          <Route path="/admin/settings" element={<AdminSettings/>}/>
          <Route path="/admin/audit" element={<AdminAudit/>}/>
          <Route path="/admin/failover" element={<FailoverManagement/>}/>
          <Route path="/admin/simulator" element={<WhatIfSimulator/>}/>
          <Route path="/admin/benchmark" element={<PerformanceBenchmark/>}/>
          <Route path="/admin/profile" element={<Profile/>}/>
          <Route path="/admin/*" element={<Navigate to="/admin/dashboard"/>}/>
        </>:<>
          <Route path="/" element={<Navigate to="/user/dashboard" replace/>}/>
          <Route path="/user/dashboard" element={<UserDashboard/>}/>
          <Route path="/user/nodes" element={<Nodes/>}/>
          <Route path="/user/tasks" element={<Tasks/>}/>
          <Route path="/user/monitoring" element={<Monitoring/>}/>
          <Route path="/user/security" element={<Security/>}/>
          <Route path="/user/assistant" element={<Assistant/>}/>
          <Route path="/user/reports" element={<Reports/>}/>
          <Route path="/user/profile" element={<Profile/>}/>
          <Route path="/user/settings" element={<UserSettings/>}/>
          <Route path="/user/failover" element={<FailoverManagement/>}/>
          <Route path="/user/*" element={<Navigate to="/user/dashboard"/>}/>
          <Route path="/admin/*" element={<div className="card"><h1>Access denied</h1><p>You do not have permission to access administrator pages.</p></div>}/>
        </>}
        </Routes></GlassProfileMorph></div>
      <GlassDock role={role}/>
    </main>
  </div>;
}

function SessionGate() {
  const [account,setAccount]=useState<any>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [attempt,setAttempt]=useState(0);

  useEffect(()=>{
    let active=true;
    api.get("/api/auth/me")
      .then(({data})=>{
        if(!active)return;
        localStorage.setItem("mec_user",JSON.stringify(data));
        setAccount(data);
        setError("");
      })
      .catch(reason=>{if(active)setError(apiErrorMessage(reason,"Could not verify your account."))})
      .finally(()=>{if(active)setLoading(false)});
    return ()=>{active=false};
  },[attempt]);

  if(loading)return <div className="auth"><div className="card settings-card" role="status">Verifying account...</div></div>;
  if(error)return <div className="auth"><section className="card settings-card"><h1>Account verification failed</h1><p role="alert">{error}</p><button className="primary" onClick={()=>{setLoading(true);setAttempt(value=>value+1)}}>Retry</button></section></div>;
  if(!account)return <Navigate to="/login" replace/>;
  return <Layout role={account.role.toLowerCase()==="admin"?"admin":"user"}/>;
}

export default function App(){
  const token=localStorage.getItem("mec_token");
  return <SplashCurtain><Routes>
    <Route path="/" element={token?<SessionGate/>:<Landing/>}/>
    <Route path="/login" element={<Login/>}/>
    <Route path="/register" element={<Register/>}/>
    <Route path="/*" element={!token?<Navigate to="/login" replace/>:<SessionGate/>}/>
  </Routes></SplashCurtain>;
}
