import { useEffect, useState } from "react";
import { api } from "../services/api";
import { PageHeader, StatusBadge, EmptyState } from "../components/DesignSystem";
import { UserPlus } from "lucide-react";

export default function AdminUsers(){
 const [users,setUsers]=useState<any[]>([]);
 const [form,setForm]=useState({name:"",email:"",password:"",role:"user"});
 const [message,setMessage]=useState("");
 async function load(){setUsers((await api.get("/api/admin/users")).data)}
 useEffect(()=>{load()},[]);
 async function changeRole(id:number,role:string){await api.put(`/api/admin/users/${id}/role`,{role});load()}
 async function createAccount(e:React.FormEvent){
  e.preventDefault();setMessage("");
  try{
   await api.post("/api/auth/users",form);
   setForm({name:"",email:"",password:"",role:"user"});
   setMessage("Account created successfully.");
   await load();
  }catch(error:any){setMessage(error.response?.data?.detail||"Account creation failed.");}
 }
 async function editAccount(u:any){
  const name=window.prompt("Account name",u.name);
  if(name===null||name.trim().length<2)return;
  await api.patch(`/api/auth/users/${u.id}`,{name});
  await load();
 }
 async function toggleActive(u:any){
  await api.patch(`/api/auth/users/${u.id}`,{is_active:!u.is_active});
  await load();
 }
 async function removeAccount(u:any){
  if(!window.confirm(`Delete account ${u.email}?`))return;
  await api.delete(`/api/auth/users/${u.id}`);
  await load();
 }
 return <><PageHeader title="User & Admin Management" description="Create and manage accounts and role assignments" actions={<UserPlus size={18}/>}/>
 {message&&<div className={`alert ${message.includes("successfully")?"success":"error"}`}>{message}</div>}
 <form className="card form-grid" onSubmit={createAccount}>
  <label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
  <label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
  <label>Password<input type="password" minLength={8} required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>
  <label>Account role<select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="user">USER</option><option value="admin">ADMIN</option></select></label>
  <div className="form-actions"><button className="primary" type="submit">Create account</button></div>
 </form>
 {users.length===0?<EmptyState title="No users found" description="Registered accounts will appear here."/>:
 <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>{users.map(u=><tr key={u.id}>
  <td><strong>{u.name}</strong></td><td>{u.email}</td>
  <td><select aria-label={`Role for ${u.name}`} value={u.role} onChange={e=>changeRole(u.id,e.target.value)}><option value="user">USER</option><option value="admin">ADMIN</option></select></td>
  <td><StatusBadge status={u.is_active?"Active":"Inactive"}>{u.is_active?"Active":"Inactive"}</StatusBadge></td>
  <td><div className="row-actions"><button className="button-quiet" onClick={()=>editAccount(u)}>Edit</button><button className="button-quiet" onClick={()=>toggleActive(u)}>{u.is_active?"Deactivate":"Activate"}</button><button className="button-danger" onClick={()=>removeAccount(u)}>Delete</button></div></td>
 </tr>)}</tbody></table></div></div>}</>;
}
