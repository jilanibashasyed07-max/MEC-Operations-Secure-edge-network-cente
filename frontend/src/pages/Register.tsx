import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { Server } from "lucide-react";
import { apiErrorMessage } from "../services/errors";

export default function Register() {
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(""); const [minimumLength,setMinimumLength]=useState(8);
  const [registrationEnabled,setRegistrationEnabled]=useState<boolean | null>(null);
  const [loadingPolicy,setLoadingPolicy]=useState(true); const [submitting,setSubmitting]=useState(false);
  const navigate=useNavigate();
  useEffect(()=>{
    api.get("/api/auth/policy")
      .then(({data})=>{
        if(typeof data?.registration_enabled!=="boolean"||typeof data?.password_min_length!=="number"){
          throw new Error("The registration policy response was invalid. Check the Vercel API URL and Render service.");
        }
        setMinimumLength(data.password_min_length);
        setRegistrationEnabled(data.registration_enabled);
      })
      .catch(reason=>{setError(apiErrorMessage(reason,"Could not load registration policy. Verify VITE_API_BASE_URL and Render availability."))})
      .finally(()=>setLoadingPolicy(false));
  },[]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if(registrationEnabled!==true||loadingPolicy)return;
    setError("");setSubmitting(true);
    try { await api.post("/api/auth/register",{name,email,password}); navigate("/login"); }
    catch(reason){ setError(apiErrorMessage(reason,"Registration failed.")); }
    finally{setSubmitting(false)}
  }
  return <div className="auth"><form onSubmit={submit}>
    <div className="auth-brand"><Server/><div><strong>MEC Operations</strong><span>Secure edge network center</span></div></div>
    <h1>Create operator account</h1>{error&&<div className="alert error">{error}</div>}
    {registrationEnabled===false&&!loadingPolicy&&<div className="alert error">Public account registration is disabled. Contact an administrator.</div>}
    <label>Name<input value={name} onChange={e=>setName(e.target.value)} required/></label>
    <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>
    <label>Password<input type="password" minLength={minimumLength} value={password} onChange={e=>setPassword(e.target.value)} required/><small>At least {minimumLength} characters.</small></label>
    <button className="primary" type="submit" disabled={loadingPolicy||submitting||registrationEnabled!==true}>{submitting?"Creating...":"Create account"}</button><div className="auth-link"><Link to="/login">Back to login</Link></div>
  </form></div>;
}
