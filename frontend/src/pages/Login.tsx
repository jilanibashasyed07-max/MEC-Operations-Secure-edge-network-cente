import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { RadioTower } from "lucide-react";
import { api } from "../services/api";

export default function Login() {
  const [email,setEmail]=useState("admin@mec.example.com");
  const [password,setPassword]=useState("Admin@123!");
  const [error,setError]=useState("");
  const navigate=useNavigate();
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    try {
      const {data}=await api.post("/api/auth/login",{email,password});
      localStorage.setItem("mec_token",data.access_token);
      localStorage.setItem("mec_user",JSON.stringify(data.user));
      navigate(data.user.role.toLowerCase() === "admin" ? "/admin/dashboard" : "/user/dashboard");
      location.reload();
    } catch (e:any) { setError(e.response?.data?.detail || "Login failed"); }
  }
  return <div className="auth"><form onSubmit={submit}>
    <div className="auth-brand"><RadioTower/><div><strong>MEC Operations</strong><span>Secure edge network center</span></div></div>
    <h1>Welcome back</h1><p>Sign in to the operations dashboard</p>
    {error && <div className="alert error">{error}</div>}
    <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
    <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>
    <button className="primary" type="submit">Sign in</button>
    <div className="auth-link">New operator? <Link to="/register">Create account</Link></div>
  </form></div>;
}
