import { useState } from "react";
import { api } from "../services/api";

export default function Profile(){
 const user=JSON.parse(localStorage.getItem("mec_user")||"{}");
 const [name,setName]=useState(user.name||"");
 const [currentPassword,setCurrentPassword]=useState("");
 const [newPassword,setNewPassword]=useState("");
 const [message,setMessage]=useState("");
 async function save(e:React.FormEvent){e.preventDefault();const {data}=await api.put("/api/auth/profile",{name});localStorage.setItem("mec_user",JSON.stringify({...user,...data}));setMessage("Profile updated")}
 async function password(e:React.FormEvent){e.preventDefault();await api.put("/api/auth/password",{current_password:currentPassword,new_password:newPassword});setCurrentPassword("");setNewPassword("");setMessage("Password updated")}
 return <><div className="page-title"><div><h1>Profile</h1><p>Account and access information</p></div></div>
 {message&&<div className="alert success">{message}</div>}
 <section className="card profile"><div className="avatar">{name?.[0]||"U"}</div><div><h2>{name||"Operator"}</h2><p>{user.email}</p><span className="badge">{user.role}</span></div></section>
 <form className="card node-form" onSubmit={save}><input value={name} onChange={e=>setName(e.target.value)} required/><button className="primary">Save profile</button></form>
 <form className="card node-form" onSubmit={password}><input type="password" required placeholder="Current password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/><input type="password" minLength={8} required placeholder="New password" value={newPassword} onChange={e=>setNewPassword(e.target.value)}/><button className="primary">Change password</button></form></>;
}
