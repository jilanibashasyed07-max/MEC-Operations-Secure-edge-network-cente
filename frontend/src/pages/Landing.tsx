import { useEffect, useState } from "react";
import { Activity, ArrowDown, ArrowRight, ArrowUp, Check, ChevronRight, Cpu, Gauge, Menu, Network, Server, ShieldCheck, Sparkles, X, Zap } from "lucide-react";
import { Link } from "react-router-dom";

const sections = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "How It Works" },
  { id: "architecture", label: "Architecture" },
  { id: "benefits", label: "Benefits" },
  { id: "contact", label: "Contact" },
];

const features = [
  { icon: Network, number: "01", title: "Intelligent task allocation", description: "Match workload requirements with edge nodes using capacity, bandwidth and latency signals." },
  { icon: ShieldCheck, number: "02", title: "Automatic failover", description: "Recover from node unavailability and keep eligible tasks moving through the network." },
  { icon: Activity, number: "03", title: "Network monitoring", description: "Understand traffic, latency, packet loss and infrastructure health in one operations view." },
  { icon: Sparkles, number: "04", title: "Gemini AI insights", description: "Get concise recommendations grounded in a snapshot of current network metrics." },
  { icon: Gauge, number: "05", title: "Performance benchmarking", description: "Compare allocation strategies against repeatable, configurable workloads." },
];

export default function Landing() {
  const [activeSection, setActiveSection] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const observedSections = sections
      .map(({ id }) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    const revealElements = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        if (entry.target.id) setActiveSection(entry.target.id);
        entry.target.classList.add("is-visible");
      });
    }, { rootMargin: "-88px 0px -58% 0px", threshold: 0 });

    observedSections.forEach((element) => observer.observe(element));
    revealElements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  function navigateToSection(id: string) {
    setActiveSection(id);
    setMenuOpen(false);
  }

  return (
    <main className="landing-page">
      <header className="landing-navbar">
        <div className="landing-navbar-inner">
          <a className="landing-brand" href="#home" aria-label="MEC Operations Center home" onClick={() => navigateToSection("home")}>
            <span className="landing-brand-mark"><Server size={20}/></span>
            <span><strong>MEC OPERATIONS</strong><small>SECURE EDGE NETWORK CENTER</small></span>
          </a>
          <button className="landing-menu-toggle" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen} aria-controls="landing-navigation" onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X size={20}/> : <Menu size={20}/>}
          </button>
          <nav id="landing-navigation" className={`landing-navigation${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
            {sections.map(({ id, label }) => (
              <a key={id} href={`#${id}`} aria-current={activeSection === id ? "location" : undefined}
                className={activeSection === id ? "active" : ""} onClick={() => navigateToSection(id)}>{label}</a>
            ))}
            <Link className="landing-nav-login" to="/login" onClick={() => setMenuOpen(false)}>Login <ArrowRight size={15}/></Link>
          </nav>
        </div>
      </header>

      <section className="landing-hero" id="home">
        <div className="landing-hero-content">
          <div className="landing-eyebrow"><span/> INTELLIGENCE AT THE EDGE</div>
          <h1>AI-Secured <span>Mobile Edge</span> Computing</h1>
          <p>Intelligent edge-node allocation, low-latency operations and automated failover — designed for a network that never stands still.</p>
          <div className="landing-actions">
            <Link className="landing-button landing-button-primary" to="/login">Enter operations center <ArrowRight size={17}/></Link>
            <a className="landing-button landing-button-secondary" href="#features" onClick={() => navigateToSection("features")}>Explore features <ArrowDown size={16}/></a>
          </div>
          <div className="landing-trust"><Zap size={15}/> Intelligent operations. Resilient by design.</div>
        </div>
        <a className="landing-scroll" href="#features" aria-label="Scroll to features" onClick={() => navigateToSection("features")}><span/>SCROLL TO EXPLORE</a>
      </section>

      <section className="landing-section landing-about" id="about">
        <div className="landing-about-copy" data-reveal>
          <div className="landing-section-kicker">01 / ABOUT THE PROJECT</div>
          <h2>Edge computing,<br/><span>operated with clarity.</span></h2>
          <p>MEC Operations Center brings the essential tools for managing a mobile edge environment into one role-aware workspace. Inspect edge nodes, allocate tasks, monitor simulated telemetry and evaluate operational scenarios.</p>
          <p>It combines deterministic infrastructure workflows with optional AI-assisted recommendations, keeping people in control of every operational decision.</p>
          <a className="landing-text-link" href="#architecture" onClick={() => navigateToSection("architecture")}>Explore the architecture <ArrowRight size={16}/></a>
        </div>
        <div className="landing-about-visual" data-reveal aria-label="Edge node network illustration">
          <div className="landing-orbit orbit-one"/><div className="landing-orbit orbit-two"/>
          <div className="landing-orbit-node node-north"><Server size={18}/><span>EDGE NODE</span></div>
          <div className="landing-orbit-node node-south"><Server size={18}/><span>EDGE NODE</span></div>
          <div className="landing-orbit-center"><Network size={28}/><strong>MEC</strong><small>CONTROL CENTER</small></div>
          <div className="landing-orbit-node node-east"><Activity size={18}/><span>TELEMETRY</span></div>
          <div className="landing-orbit-line line-one"/><div className="landing-orbit-line line-two"/><div className="landing-orbit-line line-three"/>
        </div>
      </section>

      <section className="landing-section landing-features" id="features">
        <div className="landing-section-heading" data-reveal>
          <div className="landing-section-kicker">02 / PLATFORM CAPABILITIES</div>
          <h2>One center.<br/><span>Every edge in view.</span></h2>
          <p>Tools to allocate, observe and improve your mobile edge network.</p>
        </div>
        <div className="landing-feature-grid">
          {features.map(({ icon: Icon, number, title, description }) => (
            <article className="landing-feature-card" key={title} data-reveal>
              <div className="landing-feature-top"><span className="landing-feature-icon"><Icon size={21}/></span><span className="landing-feature-number">{number}</span></div>
              <h3>{title}</h3>
              <p>{description}</p>
              <Link to="/login" aria-label={`Sign in to explore ${title}`}>Explore in workspace <ArrowRight size={15}/></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section landing-process" id="how-it-works">
        <div className="landing-section-heading" data-reveal>
          <div className="landing-section-kicker">03 / HOW IT WORKS</div>
          <h2>From workload to <span>decision.</span></h2>
          <p>A clear operational flow, from request to insight.</p>
        </div>
        <div className="landing-steps">
          {[
            { icon: Cpu, number: "01", title: "Describe the workload", text: "Define task requirements such as compute, memory, bandwidth and latency." },
            { icon: Network, number: "02", title: "Evaluate edge capacity", text: "Review eligible nodes and allocation outcomes against available resources." },
            { icon: Activity, number: "03", title: "Monitor and improve", text: "Follow telemetry, respond to node changes and compare strategies with simulations." },
          ].map(({ icon: Icon, number, title, text }) => (
            <article className="landing-step" key={number} data-reveal>
              <div className="landing-step-icon"><Icon size={21}/><span>{number}</span></div>
              <h3>{title}</h3><p>{text}</p>
              <ChevronRight className="landing-step-arrow" size={18}/>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section landing-architecture" id="architecture">
        <div className="landing-section-heading" data-reveal>
          <div className="landing-section-kicker">04 / SYSTEM ARCHITECTURE</div>
          <h2>Connected layers.<br/><span>One operational picture.</span></h2>
          <p>A conceptual view of how the MEC Operations Center brings network workflows together.</p>
        </div>
        <div className="landing-architecture-card" data-reveal>
          <div className="landing-architecture-label">OPERATIONAL FLOW <span>SIMULATED ENVIRONMENT</span></div>
          <div className="landing-flow">
            <div className="landing-flow-node"><span><Zap size={20}/></span><strong>Workload</strong><small>Task requirements</small></div>
            <div className="landing-flow-connector"><i/><span>Allocate</span><i/></div>
            <div className="landing-flow-node flow-center"><span><Network size={20}/></span><strong>MEC control plane</strong><small>Policy · allocation · failover</small></div>
            <div className="landing-flow-connector"><i/><span>Coordinate</span><i/></div>
            <div className="landing-flow-node"><span><Server size={20}/></span><strong>Edge nodes</strong><small>Compute · network · storage</small></div>
          </div>
          <div className="landing-architecture-footer">
            <span><Activity size={15}/> Telemetry and status</span><span/>
            <span><ShieldCheck size={15}/> Role-aware access</span><span/>
            <span><Sparkles size={15}/> Optional AI insights</span>
          </div>
        </div>
      </section>

      <section className="landing-section landing-benefits" id="benefits">
        <div className="landing-section-heading" data-reveal>
          <div className="landing-section-kicker">05 / OPERATIONAL BENEFITS</div>
          <h2>Make complex operations<br/><span>easier to reason about.</span></h2>
        </div>
        <div className="landing-benefit-grid">
          {[
            { title: "A clearer network picture", text: "Bring node health, task distribution and simulated telemetry into a shared view." },
            { title: "Decisions with context", text: "Inspect allocation eligibility and compare workload scenarios before acting." },
            { title: "Resilience by workflow", text: "Keep failover operations and recovery status visible to the right roles." },
            { title: "Insights without blind action", text: "Use AI recommendations as decision support; operational changes remain explicit." },
          ].map(({ title, text }) => (
            <article className="landing-benefit" key={title} data-reveal><Check size={17}/><div><h3>{title}</h3><p>{text}</p></div></article>
          ))}
        </div>
      </section>

      <section className="landing-contact" id="contact">
        <div className="landing-contact-glow"/>
        <div className="landing-section-kicker">06 / GET STARTED</div>
        <h2>Bring your edge operations<br/><span>into focus.</span></h2>
        <p>Sign in to explore the operational workspace or create an account if registration is available.</p>
        <div className="landing-actions">
          <Link className="landing-button landing-button-primary" to="/login">Login to MEC <ArrowRight size={17}/></Link>
          <Link className="landing-button landing-button-secondary" to="/register">Create account</Link>
        </div>
      </section>

      <footer className="landing-footer">
        <span><Server size={16}/> MEC Operations Center</span>
        <a href="#home" onClick={() => navigateToSection("home")}>Back to top <ArrowUp size={14}/></a>
        <span>Secure, intelligent edge management</span>
      </footer>
    </main>
  );
}
