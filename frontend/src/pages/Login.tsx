import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Server, ShieldCheck } from "lucide-react";
import { api } from "../services/api";
import { apiErrorMessage } from "../services/errors";

export default function Login() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [showPassword,setShowPassword]=useState(false);
  const [error,setError]=useState("");
  const [submitting,setSubmitting]=useState(false);
  const navigate=useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if(submitting)return;
    setError("");
    setSubmitting(true);
    try {
      const {data}=await api.post("/api/auth/login",{email:email.trim(),password});
      localStorage.setItem("mec_token",data.access_token);
      localStorage.setItem("mec_user",JSON.stringify(data.user));
      navigate(data.user.role.toLowerCase() === "admin" ? "/admin/dashboard" : "/user/dashboard");
      location.reload();
    } catch (reason) {
      setError(apiErrorMessage(reason,"Login failed."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <Link className="login-brand" to="/">
          <span className="login-brand-icon"><Server size={22}/></span>
          <span><strong>MEC OPERATIONS</strong><small>SECURE EDGE NETWORK CENTER</small></span>
        </Link>
        <div className="login-visual-copy">
          <span className="login-eyebrow"><i/> SECURE EDGE OPERATIONS</span>
          <h1>Bring intelligence<br/>closer to <em>everything.</em></h1>
          <p>Coordinate edge infrastructure with intelligent allocation, live visibility and resilient failover.</p>
        </div>
        <div className="login-visual-footer"><ShieldCheck size={18}/><span>Protected access for authorized operators</span></div>
      </section>

      <section className="login-panel">
        <div className="login-panel-inner">
          <Link className="login-back" to="/"><ArrowLeft size={16}/> Back to home</Link>
          <div className="login-form-heading">
            <span className="login-form-mark"><Server size={19}/></span>
            <div className="login-eyebrow">MEC OPERATIONS CENTER</div>
            <h2>Welcome back</h2>
            <p>Sign in to continue to your secure workspace.</p>
          </div>
          <form className="login-form" onSubmit={submit}>
            {error && <div className="alert error" role="alert">{error}</div>}
            <label htmlFor="login-email">Email address</label>
            <input id="login-email" type="email" name="email" autoComplete="username" value={email}
              onChange={event=>setEmail(event.target.value)} placeholder="you@organization.com" required/>
            <label htmlFor="login-password">Password</label>
            <div className="login-password-wrap">
              <input id="login-password" type={showPassword?"text":"password"} name="password"
                autoComplete="current-password" value={password} onChange={event=>setPassword(event.target.value)}
                placeholder="Enter your password" required/>
              <button type="button" className="login-password-toggle" onClick={()=>setShowPassword(value=>!value)}
                aria-label={showPassword?"Hide password":"Show password"} aria-pressed={showPassword}>
                {showPassword?<EyeOff size={18}/>:<Eye size={18}/>}
              </button>
            </div>
            <button className="login-submit" type="submit" disabled={submitting}>
              {submitting?"Signing in...":"Sign in securely"} {!submitting&&<ArrowRight size={17}/>}
            </button>
            <div className="login-create">New operator? <Link to="/register">Create an account <ArrowRight size={14}/></Link></div>
          </form>
          <div className="login-assurance"><ShieldCheck size={15}/> Credentials are protected by MEC account security.</div>
        </div>
      </section>
    </main>
  );
}
