import { useState } from "react";
import { api } from "../services/api";
import { PageHeader, StatusBadge } from "../components/DesignSystem";

export default function Profile(){
 const user=JSON.parse(localStorage.getItem("mec_user")||"{}");
 const [name,setName]=useState(user.name||"");
 const [currentPassword,setCurrentPassword]=useState("");
 const [newPassword,setNewPassword]=useState("");
 const [message,setMessage]=useState("");
 async function save(e:React.FormEvent){e.preventDefault();const {data}=await api.put("/api/auth/profile",{name});localStorage.setItem("mec_user",JSON.stringify({...user,...data}));setMessage("Profile updated")}
 async function password(e:React.FormEvent){e.preventDefault();await api.put("/api/auth/password",{current_password:currentPassword,new_password:newPassword});setCurrentPassword("");setNewPassword("");setMessage("Password updated")}
 return <><PageHeader title="Profile and Settings" description="Account information and password management"/>
 {message&&<div className="alert success">{message}</div>}
 <section className="card profile"><div className="avatar">{name?.[0]||"U"}</div><div><h2>{name||"Operator"}</h2><p>{user.email}</p><StatusBadge status={user.role||"user"}>{(user.role||"user").toUpperCase()}</StatusBadge></div></section>
 <div className="chart-grid chart-grid-2">
  <form className="card form-grid" onSubmit={save}><label>Display name<input value={name} onChange={e=>setName(e.target.value)} required/></label><div className="form-actions"><button className="primary">Save profile</button></div></form>
  <form className="card form-grid" onSubmit={password}><label>Current password<input type="password" required value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label><label>New password<input type="password" minLength={8} required value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label><div className="form-actions"><button className="primary">Change password</button></div></form>
 </div></>;
}
