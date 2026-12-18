import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { Server } from "lucide-react";

export default function Register() {
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(""); const navigate=useNavigate();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await api.post("/api/auth/register",{name,email,password}); navigate("/login"); }
    catch(e:any){ setError(e.response?.data?.detail || "Registration failed"); }
  }
  return <div className="auth"><form onSubmit={submit}>
    <div className="auth-brand"><Server/><div><strong>MEC Operations</strong><span>Secure edge network center</span></div></div>
    <h1>Create operator account</h1>{error&&<div className="alert error">{error}</div>}
    <label>Name<input value={name} onChange={e=>setName(e.target.value)} required/></label>
    <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
    <label>Password<input type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} required/></label>
    <button className="primary">Create account</button><div className="auth-link"><Link to="/login">Back to login</Link></div>
  </form></div>;
}
