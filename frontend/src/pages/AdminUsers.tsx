import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function AdminUsers(){
 const [users,setUsers]=useState<any[]>([]);
 async function load(){setUsers((await api.get("/api/admin/users")).data)}
 useEffect(()=>{load()},[]);
 async function changeRole(id:number,role:string){await api.put(`/api/admin/users/${id}/role`,{role});load()}
 return <><div className="page-title"><div><h1>User Management</h1><p>Manage registered users and roles</p></div></div>
 <div className="table card"><table><thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td><select value={u.role} onChange={e=>changeRole(u.id,e.target.value)}><option value="user">USER</option><option value="admin">ADMIN</option></select></td><td>{u.is_active?"Active":"Inactive"}</td></tr>)}</tbody></table></div></>;
}
