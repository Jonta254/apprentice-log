"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

// Handcrafted line icons — kept trade-plain, no emoji, no filled shapes.
const ICONS: Record<string, React.ReactNode> = {
  log: <><rect x="4" y="3.5" width="16" height="17" rx="2.3" /><path d="M9 3.5V6h6V3.5" /><circle cx="12" cy="13" r="3.3" /><path d="M12 11.4V13l1.3.9" /></>,
  competency: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.2" /><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6" /></>,
  signoff: <><path d="M6 3.5h7l5 5v12H6z" /><path d="M13 3.5V8.5h5" /><path d="M8.6 14.2l2 2 3.8-4" /></>,
  totals: <><path d="M3.5 20.5h17" /><path d="M6 20.5V13" /><path d="M12 20.5V6.5" /><path d="M18 20.5V10" /></>,
  private: <><path d="M12 3.2l7 2.8v5c0 4.4-3 7.5-7 8.8-4-1.3-7-4.4-7-8.8V6z" /><path d="M9 12l2 2 4-4" /></>,
  export: <><path d="M12 3.5v10.5" /><path d="M8 10.5l4 3.8 4-3.8" /><path d="M5 20.5h14" /></>,
};

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

const FEATURES = [
  { icon: "log", tint: "rgba(0,200,255,0.12)", ink: "var(--ink)", title: "Hours Logging", desc: "Record each work session by date, task, competency, site, and hours. Your running total updates the moment you save." },
  { icon: "competency", tint: "rgba(0,200,255,0.08)", ink: "var(--ink)", title: "Competency Tracking", desc: "Every entry maps to a trade competency, with a progress bar toward the hours you set for each area." },
  { icon: "signoff", tint: "rgba(52,211,153,0.12)", ink: "var(--pass)", title: "Sign-off Requests", desc: "New entries are marked pending. A supervisor reviews them and signs off — their name, the date, and any note are recorded against the entry." },
  { icon: "totals", tint: "rgba(0,200,255,0.1)", ink: "var(--ink)", title: "Live Totals", desc: "The dashboard shows exactly how many hours you have logged and how many are signed, against a target you can adjust." },
  { icon: "private", tint: "rgba(245,158,11,0.12)", ink: "var(--warn)", title: "Local & Private", desc: "Your logbook is stored only in your own browser. There is no account and no server — nothing leaves your device unless you export it." },
  { icon: "export", tint: "rgba(52,211,153,0.1)", ink: "var(--pass)", title: "Export & Print", desc: "Download a spreadsheet-ready CSV, or open a print-ready logbook — your details, every entry, and a signature declaration — to save as PDF for your training provider." },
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
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h11" />
        </svg>
        Log Hours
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
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="tech-eyebrow"><span className="sq" />Field logbook · Local-first</div>
            <h1 className="hero-title">
              Every hour on the tools,<br /><span className="accent">on the record.</span>
            </h1>
            <p className="hero-sub">
              Log your hours, get competency sign-offs, and export a submission-ready record — a free, browser-based replacement for paper books that go missing and spreadsheets nobody keeps.
            </p>
            <div className="hero-actions">
              <Link href="/log" className="btn-primary">Start Logging Hours →</Link>
              <Link href="/dashboard" className="btn-ghost">View Dashboard</Link>
            </div>
            <div className="spec-strip">
              <span>No account</span>
              <span>Stored on your device</span>
              <span>CSV + PDF export</span>
            </div>
          </div>

          {/* Annotated preview — an illustrative product shot, not real data */}
          <div className="corner-frame">
            <div className="hero-panel" role="img" aria-label="Preview of the ApprenticeLog week view showing logged hours, a progress ring, and entry sign-off status.">
              <div className="hero-panel-chrome">
                <span className="dot" style={{ background: "#ff5f57" }} />
                <span className="dot" style={{ background: "#febc2e" }} />
                <span className="dot" style={{ background: "#28c840" }} />
                <span className="mono">apprenticelog · week 27 · sample</span>
              </div>
              <div className="hero-panel-body">
                <div className="hp-top">
                  <div>
                    <div className="hp-label">Total logged</div>
                    <div className="hp-hours">642<span>h</span></div>
                    <div className="hp-sub">of 800h target</div>
                  </div>
                  <div className="hp-ring">
                    <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
                      <circle cx="48" cy="48" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                      <circle cx="48" cy="48" r="42" fill="none" stroke="url(#hpring)" strokeWidth="6" strokeLinecap="round" strokeDasharray="263.9" strokeDashoffset="52.8" transform="rotate(-90 48 48)" />
                      <defs>
                        <linearGradient id="hpring" x1="0" y1="0" x2="96" y2="96">
                          <stop offset="0%" stopColor="#00C8FF" /><stop offset="100%" stopColor="#34D399" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="hp-ring-val"><b>80%</b><small>to target</small></div>
                  </div>
                </div>
                {[
                  { task: "Switchboard wiring — main board", tag: "SWBD", h: "4.0h", ok: true },
                  { task: "Conduit run — Level 3 fit-out", tag: "CABLE", h: "6.5h", ok: true },
                  { task: "3-phase motor circuit install", tag: "MOTOR", h: "5.0h", ok: false },
                ].map((r, i) => (
                  <div className="hp-row" key={i}>
                    <span className={`hp-badge ${r.ok ? "ok" : "wait"}`}>{r.ok ? "✓" : "●"}</span>
                    <span className="task">{r.task}</span>
                    <span className="hp-tag">{r.tag}</span>
                    <span className="hp-h">{r.h}</span>
                  </div>
                ))}
                <div className="hp-foot">
                  <span><b>Signed 2</b> · Pending 1</span>
                  <span>CSV / PDF</span>
                </div>
              </div>
            </div>
          </div>
        </div>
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
            <div key={i} className="feature-card reveal" ref={addReveal} style={{ transitionDelay: `${i * 0.06}s` }}>
              <div className="feature-head">
                <div className="feature-icon" style={{ color: f.ink }}><Icon name={f.icon} /></div>
                <span className="feature-idx">{String(i + 1).padStart(2, "0")} / {String(FEATURES.length).padStart(2, "0")}</span>
              </div>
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
              { num: "04", title: "Track and export", desc: "Your dashboard shows live totals against your target and per-competency progress. Export to CSV, or generate a print-ready logbook with a declaration page to submit." },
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
                  {log.status === "signed" ? "✓ Signed" : "● Pending"}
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
