import { Navigate, Route, Routes, Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { LayoutDashboard, Network, Activity, Sparkles, Server, LogOut, ShieldCheck, UserRound, FileText, Users, Settings, RefreshCw, ChartBar, ChartNoAxesCombined, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Login from "./pages/Login";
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

const adminNav = [
  ["/admin/dashboard", "Dashboard", LayoutDashboard],
  ["/admin/nodes", "Edge Nodes", Server],
  ["/admin/tasks", "Task Management", Network],
  ["/admin/monitoring", "Network Monitoring", ChartNoAxesCombined],
  ["/admin/security", "Security Center", ShieldCheck],
  ["/admin/failover", "Failover & Simulator", RefreshCw],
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
];

function Layout({role}: {role:"admin"|"user"}) {
  const navigate=useNavigate();
  const location=useLocation();
  const [menu,setMenu]=useState(false);
  const [collapsed,setCollapsed]=useState(()=>localStorage.getItem("mec_sidebar_collapsed")==="true");
  const user=JSON.parse(localStorage.getItem("mec_user")||"{}");
  const nav=role==="admin"?adminNav:userNav;
  useEffect(()=>{localStorage.setItem("mec_sidebar_collapsed",String(collapsed))},[collapsed]);
  useEffect(()=>{setMenu(false)},[location.pathname]);
  function logout(){localStorage.removeItem("mec_token");localStorage.removeItem("mec_user");navigate("/login");}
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
      <div className="content"><GlassProfileMorph><Routes>
        {role==="admin"?<>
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
          <Route path="/user/dashboard" element={<UserDashboard/>}/>
          <Route path="/user/nodes" element={<Nodes/>}/>
          <Route path="/user/tasks" element={<Tasks/>}/>
          <Route path="/user/monitoring" element={<Monitoring/>}/>
          <Route path="/user/security" element={<Security/>}/>
          <Route path="/user/assistant" element={<Assistant/>}/>
          <Route path="/user/reports" element={<Reports/>}/>
          <Route path="/user/profile" element={<Profile/>}/>
          <Route path="/user/failover" element={<FailoverManagement/>}/>
          <Route path="/user/*" element={<Navigate to="/user/dashboard"/>}/>
          <Route path="/admin/*" element={<div className="card"><h1>Access denied</h1><p>You do not have permission to access administrator pages.</p></div>}/>
        </>}
      </Routes></GlassProfileMorph></div>
      <GlassDock role={role}/>
    </main>
  </div>;
}

export default function App(){
  const token=localStorage.getItem("mec_token");
  const user=JSON.parse(localStorage.getItem("mec_user")||"{}");
  const role=(user.role||"").toLowerCase();
  return <SplashCurtain><Routes>
    <Route path="/login" element={<Login/>}/>
    <Route path="/register" element={<Register/>}/>
    <Route path="/*" element={!token?<Navigate to="/login"/>:role==="admin"?<Layout role="admin"/>:role==="user"?<Layout role="user"/>:<Navigate to="/login"/>}/>
  </Routes></SplashCurtain>;
}
