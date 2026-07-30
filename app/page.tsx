"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const FEATURES = [
  { icon: "📋", color: "rgba(0,200,255,0.12)", title: "Hours Logging", desc: "Record each work session by date, task, competency, site, and hours. Your running total updates the moment you save." },
  { icon: "🧭", color: "rgba(0,200,255,0.08)", title: "Competency Tracking", desc: "Every entry maps to a trade competency, with a progress bar toward the hours you set for each area." },
  { icon: "✅", color: "rgba(52,211,153,0.12)", title: "Sign-off Requests", desc: "New entries are marked pending. A supervisor reviews them and signs off — their name, the date, and any note are recorded against the entry." },
  { icon: "📊", color: "rgba(168,85,247,0.12)", title: "Live Totals", desc: "The dashboard shows exactly how many hours you have logged and how many are signed, against a target you can adjust." },
  { icon: "🔒", color: "rgba(240,165,0,0.12)", title: "Local & Private", desc: "Your logbook is stored only in your own browser. There is no account and no server — nothing leaves your device unless you export it." },
  { icon: "⬇️", color: "rgba(52,211,153,0.08)", title: "CSV Export", desc: "Download your complete logbook as a spreadsheet-ready CSV any time — for your own backup or to hand to your training provider." },
];

// Illustrative preview of the interface only — not a record of anyone's real work.
const DEMO_LOGS = [
  { task: "Cable installation — conduit run, Level 3", hours: "6.5", date: "Mon 7 Jul", status: "signed" },
  { task: "Switchboard wiring — main distribution board", hours: "4.0", date: "Tue 8 Jul", status: "signed" },
  { task: "Testing and tagging — portable appliances", hours: "3.5", date: "Wed 9 Jul", status: "pending" },
  { task: "Motor circuit installation — 3 phase", hours: "5.0", date: "Thu 10 Jul", status: "pending" },
];

export default function ApprenticeLogPage() {
  const revealRefs = useRef<HTMLElement[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.1 }
    );
    revealRefs.current.forEach((el) => { if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, []);

  const addReveal = (el: HTMLElement | null) => {
    if (el && !revealRefs.current.includes(el)) revealRefs.current.push(el);
  };

  return (
    <>
      <a href="/log" className="float-cta" aria-label="Start logging hours">
        📋 Log Hours
      </a>
      <nav className="nav">
        <Link href="/" className="nav-logo">
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
            <rect width="34" height="34" rx="9" fill="url(#al-bg)"/>
            <path d="M11 24l6-14 6 14M13 20h8" stroke="url(#al-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <defs>
              <linearGradient id="al-bg" x1="0" y1="0" x2="34" y2="34"><stop offset="0%" stopColor="#061220"/><stop offset="100%" stopColor="#030810"/></linearGradient>
              <linearGradient id="al-text" x1="11" y1="10" x2="23" y2="24"><stop offset="0%" stopColor="#00C8FF"/><stop offset="100%" stopColor="#0090BB"/></linearGradient>
            </defs>
          </svg>
          <span className="nav-name">ApprenticeLog</span>
        </Link>
        <div style={{ display:"flex", alignItems:"center", gap:"1.5rem" }}>
          <Link href="/log" style={{ color:"var(--text-dim)", textDecoration:"none", fontSize:"0.875rem", fontWeight:500 }}>Log Hours</Link>
          <Link href="/dashboard" style={{ color:"var(--text-dim)", textDecoration:"none", fontSize:"0.875rem", fontWeight:500 }}>Dashboard</Link>
          <Link href="/supervisor" style={{ color:"var(--text-dim)", textDecoration:"none", fontSize:"0.875rem", fontWeight:500 }}>Supervisor</Link>
          <Link href="/log" className="nav-cta">Start Logging →</Link>
        </div>
        <button className={`hamburger${menuOpen?" open":""}`} onClick={() => setMenuOpen(m => !m)} aria-label="Menu" aria-expanded={menuOpen}>
          <span/><span/><span/>
        </button>
      </nav>
      <div className={`mobile-nav${menuOpen?" open":""}`}>
        <Link href="/log" onClick={() => setMenuOpen(false)}>Log Hours</Link>
        <Link href="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</Link>
        <Link href="/supervisor" onClick={() => setMenuOpen(false)}>Supervisor</Link>
        <Link href="/log" className="mobile-cta" onClick={() => setMenuOpen(false)}>Start Logging →</Link>
      </div>

      {/* HERO */}
      <section className="hero">
        <div className="hero-glow" />
        <div className="hero-badge">⚡ Built for trade apprentices</div>
        <h1 className="hero-title">
          The logbook trade<br />apprentices <span className="accent">deserve.</span>
        </h1>
        <p className="hero-sub">
          Log your hours, track competency sign-offs, and export your record — a free, browser-based replacement for paper books that go missing and spreadsheets nobody submits.
        </p>
        <div className="hero-actions">
          <Link href="/log" className="btn-primary">Start Logging Hours →</Link>
          <Link href="/dashboard" className="btn-ghost">View Dashboard</Link>
        </div>
        <p style={{ marginTop: "1.5rem", fontSize: "0.82rem", color: "var(--text-mute)" }}>
          No sign-up. Your logbook stays in your browser.
        </p>
      </section>

      {/* PROBLEM STATEMENT */}
      <div style={{ background: "var(--bg2)", padding: "5rem 1.5rem", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 800, margin: "0 auto", textAlign: "center" }}>
          <p className="section-label" style={{ justifyContent: "center", display: "flex" }}>Why it exists</p>
          <p style={{ fontSize: "clamp(1.3rem,3vw,2rem)", fontWeight: 700, lineHeight: 1.45, letterSpacing: "-0.02em", color: "var(--text)" }}>
            Trade apprenticeships still run on paper logbooks and loose spreadsheets. A book can be lost, water-damaged, or left on a site — and with it, months of recorded hours. A digital record that lives somewhere reliable, that a supervisor can sign, and that you can export, shouldn&apos;t be a hard thing to have.
          </p>
          <p style={{ marginTop: "1.5rem", color: "var(--text-dim)", fontSize: "0.9rem" }}>
            ApprenticeLog is a small, honest tool aimed at that specific problem.
          </p>
        </div>
      </div>

      {/* FEATURES */}
      <section className="section">
        <p className="section-label reveal" ref={addReveal}>What it does</p>
        <h2 className="section-title reveal" ref={addReveal}>The core of a logbook, done properly.</h2>
        <p className="section-sub reveal" ref={addReveal}>No PDF to fill in by hand. No spreadsheet to maintain. Everything below works right now, in your browser.</p>
        <div className="feature-grid">
          {FEATURES.map((f, i) => (
            <div key={i} className="feature-card reveal" ref={addReveal} style={{ transitionDelay: `${i * 0.07}s` }}>
              <div className="feature-icon" style={{ background: f.color }}>{f.icon}</div>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section style={{ padding: "5rem 1.5rem", background: "var(--bg2)", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <p className="section-label reveal" ref={addReveal}>How it works</p>
          <h2 className="section-title reveal" ref={addReveal}>Log, sign off, track, export.</h2>
          <p className="section-sub reveal" ref={addReveal}>Four steps. No paper, no chasing, no lost records.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem" }}>
            {[
              { num: "01", title: "Log your hours", desc: "Record each session — date, hours, task, competency, and site. It saves to your browser instantly and updates your totals." },
              { num: "02", title: "Request a sign-off", desc: "Every new entry is marked pending, ready for the supervisor who oversaw the work to review it." },
              { num: "03", title: "Supervisor signs off", desc: "On the same device, your supervisor opens the review page, checks the entry, enters their own name, and signs it. Their name and the date are stamped onto the record." },
              { num: "04", title: "Track and export", desc: "Your dashboard shows live totals against your target and per-competency progress. Export the whole logbook to CSV whenever you need a copy." },
            ].map((step, i) => (
              <div key={i} className="step-card reveal" ref={addReveal} style={{ transitionDelay: `${i * 0.08}s` }}>
                <div className="step-num">{step.num}</div>
                <div style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "0.5rem", paddingRight: "3rem" }}>{step.title}</div>
                <div style={{ fontSize: "0.875rem", color: "var(--text-dim)", lineHeight: 1.65 }}>{step.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DEMO LOGBOOK */}
      <section id="demo" style={{ padding: "5rem 1.5rem", background: "var(--bg2)", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 860, margin: "0 auto" }}>
          <p className="section-label reveal" ref={addReveal}>Interface preview</p>
          <h2 className="section-title reveal" ref={addReveal}>What the logbook looks like.</h2>
          <p className="section-sub reveal" ref={addReveal}>An illustrative example of the week view — your real entries and totals live on your dashboard.</p>
          <div className="logbook-demo reveal" ref={addReveal}>
            <div className="logbook-header">
              <div>
                <div style={{ fontWeight: 800, fontSize: "1rem" }}>Week Log — example</div>
                <div style={{ fontSize: "0.85rem", color: "var(--text-dim)", marginTop: "2px" }}>Electrical trade · illustrative data</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "1.5rem", fontWeight: 900, color: "var(--ink)" }}>19.0 h</div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>this example week</div>
              </div>
            </div>
            <div className="logbook-row logbook-row-head">
              <span>Task</span><span>Hours</span><span>Date</span><span>Status</span>
            </div>
            {DEMO_LOGS.map((log, i) => (
              <div key={i} className="logbook-row">
                <span className="logbook-task">{log.task}</span>
                <span className="logbook-hours">{log.hours}h</span>
                <span style={{ fontSize: "0.85rem", color: "var(--text-dim)" }}>{log.date}</span>
                <span className={`logbook-status ${log.status === "signed" ? "status-signed" : "status-pending"}`}>
                  {log.status === "signed" ? "✓ Signed" : "⏳ Pending"}
                </span>
              </div>
            ))}
          </div>
          <p style={{ marginTop: "1rem", textAlign: "center", fontSize: "0.8rem", color: "var(--text-mute)" }}>
            Illustrative preview — not a record of any real person&apos;s hours.
          </p>
        </div>
      </section>

      {/* FREE & OPEN */}
      <section className="section">
        <p className="section-label reveal" ref={addReveal}>Free &amp; open</p>
        <h2 className="section-title reveal" ref={addReveal}>No account. No billing. Yours.</h2>
        <p className="section-sub reveal" ref={addReveal}>
          ApprenticeLog is a free personal-project tool. There are no paid tiers and no data collection — it runs entirely in your browser and your logbook is stored on your own device.
        </p>
        <div className="feature-grid">
          {[
            { title: "Free to use", desc: "Log unlimited hours and sign-offs. There is nothing to pay and nothing to subscribe to." },
            { title: "No sign-up", desc: "Open the page and start. No email, no password, no personal details required." },
            { title: "Your data stays local", desc: "Entries are saved in this browser only. Clearing your browser data clears the logbook, so export a CSV to back it up." },
          ].map((c, i) => (
            <div key={i} className="feature-card reveal" ref={addReveal} style={{ transitionDelay: `${i * 0.07}s` }}>
              <div className="feature-title">{c.title}</div>
              <div className="feature-desc">{c.desc}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "2.5rem", display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link href="/log" className="btn-primary">Start Logging Hours →</Link>
          <Link href="/dashboard" className="btn-ghost">View Dashboard</Link>
        </div>
      </section>

      {/* HONEST NOTE */}
      <div style={{ background: "var(--bg2)", padding: "4rem 1.5rem", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 720, margin: "0 auto" }}>
          <span className="compliance-badge">A note on what this is</span>
          <p className="quote-block" style={{ fontStyle: "normal", color: "rgba(255,255,255,0.65)" }}>
            This is an independent tool, not affiliated with any training authority or certificate board, and it doesn&apos;t claim to meet any specific regulator&apos;s format. Treat it as a reliable working record and a backup — and always confirm the exact requirements and accepted formats with your own training provider before you rely on it for a formal submission.
          </p>
          <p style={{ fontSize: "0.85rem", color: "var(--text-mute)", marginTop: "0.5rem" }}>
            — Built by Brian Josiah
          </p>
        </div>
      </div>

      {/* GET STARTED */}
      <section id="get-started" style={{ padding: "5rem 1.5rem", background: "var(--bg2)", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 560, margin: "0 auto", textAlign: "center" }}>
          <p className="section-label" style={{ justifyContent: "center", display: "flex" }}>Get started</p>
          <h2 className="section-title" style={{ textAlign: "center" }}>It works right now.</h2>
          <p className="section-sub" style={{ margin: "0 auto 2rem", textAlign: "center" }}>
            There&apos;s no waitlist and nothing to install. Open the logbook, add your first entry, and your totals start tracking immediately.
          </p>
          <div style={{ display:"flex", gap:12, justifyContent:"center", flexWrap:"wrap" }}>
            <Link href="/log" className="btn-primary" style={{ fontSize:"1rem", padding:"1rem 2.5rem" }}>Start Logging Now →</Link>
            <Link href="/dashboard" className="btn-ghost" style={{ fontSize:"1rem", padding:"1rem 2rem" }}>View Dashboard</Link>
          </div>
        </div>
      </section>

      <footer style={{ borderTop: "1px solid var(--border)", padding: "3rem 1.5rem" }}>
        <div className="footer">
          <div className="footer-copy">ApprenticeLog · Built by Brian Josiah</div>
          <a href="https://josiah.rawsignal.dev" target="_blank" rel="noopener" className="footer-link">← Back to Portfolio</a>
        </div>
      </footer>
    </>
  );
}
