import { useEffect, useState } from "react";
import { api } from "../services/api";
import { PageHeader, StatusBadge, EmptyState } from "../components/DesignSystem";

export default function AdminUsers(){
 const [users,setUsers]=useState<any[]>([]);
 async function load(){setUsers((await api.get("/api/admin/users")).data)}
 useEffect(()=>{load()},[]);
 async function changeRole(id:number,role:string){await api.put(`/api/admin/users/${id}/role`,{role});load()}
 return <><PageHeader title="User Management" description="Manage registered users and administrative roles"/>
 {users.length===0?<EmptyState title="No users found" description="Registered accounts will appear here."/>:
 <div className="table-card card"><div className="table-scroll"><table><thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td><strong>{u.name}</strong></td><td>{u.email}</td><td><select aria-label={`Role for ${u.name}`} value={u.role} onChange={e=>changeRole(u.id,e.target.value)}><option value="user">USER</option><option value="admin">ADMIN</option></select></td><td><StatusBadge status={u.is_active?"Active":"Inactive"}>{u.is_active?"Active":"Inactive"}</StatusBadge></td></tr>)}</tbody></table></div></div>}</>;
}
