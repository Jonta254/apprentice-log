"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  type LogEntry,
  type Profile,
  EMPTY_PROFILE,
  HOUR_REQUIREMENTS,
  loadEntries,
  loadTarget,
  saveTarget,
  loadProfile,
  saveProfile,
  formatDate,
  toCsv,
  buildPrintHtml,
} from "../lib/logbook";

const PROFILE_FIELDS: { key: keyof Profile; label: string; placeholder: string; type?: string }[] = [
  { key: "name", label: "Name", placeholder: "Your full name" },
  { key: "trade", label: "Trade", placeholder: "e.g. Electrical" },
  { key: "qualification", label: "Qualification", placeholder: "e.g. Certificate III in Electrotechnology" },
  { key: "employer", label: "Employer", placeholder: "Company you work for" },
  { key: "provider", label: "Training provider", placeholder: "TAFE / college / RTO" },
  { key: "startDate", label: "Commenced", placeholder: "", type: "date" },
];

export default function DashboardPage() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [target, setTarget] = useState(800);
  const [loaded, setLoaded] = useState(false);
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetDraft, setTargetDraft] = useState("800");
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState<Profile>(EMPTY_PROFILE);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setEntries(loadEntries());
      const t = loadTarget();
      setTarget(t);
      setTargetDraft(String(t));
      const p = loadProfile();
      setProfile(p);
      setProfileDraft(p);
      setLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const profileFilled = Object.values(profile).some((v) => v.trim() !== "");

  function startEditProfile() {
    setProfileDraft(profile);
    setEditingProfile(true);
  }
  function commitProfile() {
    const cleaned = Object.fromEntries(
      Object.entries(profileDraft).map(([k, v]) => [k, v.trim()])
    ) as Profile;
    setProfile(cleaned);
    saveProfile(cleaned);
    setEditingProfile(false);
  }

  function printLogbook() {
    const html = buildPrintHtml(profile, entries, target);
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 350);
  }

  const totalHours = entries.reduce((s, e) => s + e.hours, 0);
  const signedHours = entries.filter((e) => e.status === "signed").reduce((s, e) => s + e.hours, 0);
  const pendingCount = entries.filter((e) => e.status === "pending").length;
  const progressPct = target > 0 ? Math.min((totalHours / target) * 100, 100) : 0;

  const byCategory: Record<string, number> = {};
  for (const e of entries) {
    byCategory[e.category] = (byCategory[e.category] ?? 0) + e.hours;
  }
  const topCategories = Object.entries(byCategory).sort(([, a], [, b]) => b - a).slice(0, 8);

  const signedEntries = entries
    .filter((e) => e.status === "signed")
    .sort((a, b) => (b.signedAt || "").localeCompare(a.signedAt || ""));

  function commitTarget() {
    const n = parseFloat(targetDraft);
    if (Number.isFinite(n) && n > 0) {
      setTarget(n);
      saveTarget(n);
    } else {
      setTargetDraft(String(target));
    }
    setEditingTarget(false);
  }

  function exportCsv() {
    if (entries.length === 0) return;
    const csv = toCsv([...entries].sort((a, b) => a.date.localeCompare(b.date)));
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `apprentice-logbook-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const inputBase: React.CSSProperties = {
    background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)",
    color: "var(--text)", fontFamily: "inherit",
  };

  return (
    <>
      <nav className="nav">
        <Link href="/" className="nav-logo">
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
            <rect width="34" height="34" rx="9" fill="url(#al-bg-db)"/>
            <path d="M11 24l6-14 6 14M13 20h8" stroke="url(#al-text-db)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <defs>
              <linearGradient id="al-bg-db" x1="0" y1="0" x2="34" y2="34"><stop offset="0%" stopColor="#061220"/><stop offset="100%" stopColor="#030810"/></linearGradient>
              <linearGradient id="al-text-db" x1="11" y1="10" x2="23" y2="24"><stop offset="0%" stopColor="#00C8FF"/><stop offset="100%" stopColor="#0090BB"/></linearGradient>
            </defs>
          </svg>
          <span className="nav-name">ApprenticeLog</span>
        </Link>
        <div style={{ display:"flex", alignItems:"center", gap:"1.5rem" }}>
          <Link href="/"          style={{ color:"var(--text-dim)",  textDecoration:"none", fontSize:"0.875rem", fontWeight:500 }}>Home</Link>
          <Link href="/log"       style={{ color:"var(--text-dim)",  textDecoration:"none", fontSize:"0.875rem", fontWeight:500 }}>Log Hours</Link>
          <Link href="/dashboard" style={{ color:"var(--ink)",       textDecoration:"none", fontSize:"0.875rem", fontWeight:700 }}>Dashboard</Link>
          <Link href="/supervisor" style={{ color:"var(--text-dim)", textDecoration:"none", fontSize:"0.875rem", fontWeight:500 }}>Supervisor</Link>
        </div>
      </nav>

      <main style={{ paddingTop:"5rem", minHeight:"100vh", background:"var(--bg)" }}>
        {/* Header */}
        <div style={{ background:"var(--bg2)", borderBottom:"1px solid var(--border)", padding:"2.5rem 2rem" }}>
          <div style={{ maxWidth:1100, margin:"0 auto", display:"flex", alignItems:"flex-end", justifyContent:"space-between", flexWrap:"wrap", gap:16 }}>
            <div>
              <div style={{ fontSize:"0.72rem", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.15em", color:"var(--ink)", marginBottom:6 }}>Dashboard</div>
              <h1 style={{ fontSize:"clamp(1.8rem,4vw,2.4rem)", fontWeight:900, letterSpacing:"-0.03em", marginBottom:4 }}>
                {profile.name ? `${profile.name}` : "My Progress"}
              </h1>
              <p style={{ color:"var(--text-dim)", fontSize:"0.95rem" }}>
                {profile.name
                  ? [profile.trade, profile.qualification].filter(Boolean).join(" · ") || "Hours logged, sign-offs recorded, and your path to completion."
                  : "Hours logged, sign-offs recorded, and your path to completion."}
              </p>
            </div>
            <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
              <button
                onClick={printLogbook}
                disabled={entries.length === 0}
                title={entries.length === 0 ? "Log some hours first" : "Open a print-ready logbook to save as PDF"}
                style={{ ...inputBase, padding:"10px 18px", fontSize:"0.875rem", fontWeight:700, cursor: entries.length === 0 ? "not-allowed" : "pointer", color:"var(--text)", display:"flex", alignItems:"center", gap:8, opacity: entries.length === 0 ? 0.5 : 1 }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9V3.5h12V9" /><rect x="4" y="9" width="16" height="7.5" rx="1.5" /><path d="M7 16.5h10V21H7z" /></svg>
                Print / PDF
              </button>
              <button
                onClick={exportCsv}
                disabled={entries.length === 0}
                title={entries.length === 0 ? "Log some hours first" : "Download your full logbook as CSV"}
                style={{ ...inputBase, padding:"10px 18px", fontSize:"0.875rem", fontWeight:700, cursor: entries.length === 0 ? "not-allowed" : "pointer", color:"var(--ink)", display:"flex", alignItems:"center", gap:8, opacity: entries.length === 0 ? 0.5 : 1 }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3.5v10.5" /><path d="M8 10.5l4 3.8 4-3.8" /><path d="M5 20.5h14" /></svg>
                Export CSV
              </button>
            </div>
          </div>
        </div>

        <div style={{ maxWidth:1100, margin:"0 auto", padding:"2rem 2rem 4rem" }}>

          {/* Apprentice details */}
          <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:"var(--radius)", padding:"1.25rem 1.5rem", marginBottom:20 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12, marginBottom: editingProfile || profileFilled ? 14 : 0 }}>
              <span style={{ fontWeight:800, fontSize:"0.95rem" }}>Apprentice details</span>
              {!editingProfile && (
                <button onClick={startEditProfile} style={{ ...inputBase, padding:"6px 14px", fontSize:"0.8rem", fontWeight:700, cursor:"pointer", color:"var(--ink)" }}>
                  {profileFilled ? "Edit" : "Add details"}
                </button>
              )}
            </div>

            {editingProfile ? (
              <>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:14 }}>
                  {PROFILE_FIELDS.map((f) => (
                    <div key={f.key}>
                      <label htmlFor={`pf-${f.key}`} style={{ display:"block", fontSize:"0.72rem", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:"var(--text-dim)", marginBottom:5 }}>{f.label}</label>
                      <input
                        id={`pf-${f.key}`}
                        type={f.type || "text"}
                        placeholder={f.placeholder}
                        value={profileDraft[f.key]}
                        max={f.type === "date" ? new Date().toISOString().split("T")[0] : undefined}
                        onChange={(e) => setProfileDraft((p) => ({ ...p, [f.key]: e.target.value }))}
                        style={{ ...inputBase, width:"100%", padding:"0.6rem 0.8rem", fontSize:"0.88rem", background:"var(--bg3)", outline:"none", colorScheme: f.type === "date" ? "dark" : undefined }}
                      />
                    </div>
                  ))}
                </div>
                <div style={{ display:"flex", gap:10, marginTop:16 }}>
                  <button onClick={commitProfile} className="btn-primary" style={{ fontSize:"0.82rem", padding:"0.55rem 1.3rem" }}>Save details</button>
                  <button onClick={() => setEditingProfile(false)} className="btn-ghost" style={{ fontSize:"0.82rem", padding:"0.55rem 1.1rem" }}>Cancel</button>
                </div>
              </>
            ) : profileFilled ? (
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:"14px 24px" }}>
                {PROFILE_FIELDS.map((f) => (
                  <div key={f.key}>
                    <div style={{ fontSize:"0.68rem", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:"var(--text-mute)", marginBottom:3 }}>{f.label}</div>
                    <div style={{ fontSize:"0.9rem", color: profile[f.key] ? "var(--text)" : "var(--text-mute)" }}>
                      {f.key === "startDate" ? (profile.startDate ? formatDate(profile.startDate) : "—") : (profile[f.key] || "—")}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize:"0.85rem", color:"var(--text-mute)", marginTop:12, lineHeight:1.6 }}>
                Add your name, trade, employer, and training provider so they appear on your printed logbook.
              </p>
            )}
          </div>

          {/* Top stats */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:14, marginBottom:28 }}>
            {[
              { label:"Total Hours Logged", val:`${totalHours.toFixed(1)}h`,    color:"var(--ink)",  sub:`of ${target}h target` },
              { label:"Hours Signed Off",   val:`${signedHours.toFixed(1)}h`,   color:"var(--pass)", sub:`${(totalHours > 0 ? (signedHours/totalHours)*100 : 0).toFixed(0)}% of logged` },
              { label:"Pending Sign-offs",  val:pendingCount.toString(),         color:"var(--warn)", sub:"awaiting supervisor" },
              { label:"Progress",           val:`${progressPct.toFixed(1)}%`,   color:"var(--ink)",  sub:"to target" },
            ].map(({ label, val, color, sub }) => (
              <div key={label} style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:"var(--radius)", padding:"1.25rem 1.5rem" }}>
                <div style={{ fontSize:"0.72rem", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", color:"var(--text-dim)", marginBottom:8 }}>{label}</div>
                <div style={{ fontSize:"1.8rem", fontWeight:900, color, letterSpacing:"-0.03em", marginBottom:4 }}>{val}</div>
                <div style={{ fontSize:"0.75rem", color:"var(--text-mute)" }}>{sub}</div>
              </div>
            ))}
          </div>

          {/* Progress bar */}
          <div style={{ background:"var(--surface)", border:"1px solid var(--border-ink)", borderRadius:"var(--radius)", padding:"1.5rem 1.75rem", marginBottom:28 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12, alignItems:"center", flexWrap:"wrap", gap:8 }}>
              <span style={{ fontWeight:700, fontSize:"0.9rem" }}>Apprenticeship Progress</span>
              {editingTarget ? (
                <span style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <span style={{ fontSize:"0.78rem", color:"var(--text-dim)" }}>{totalHours.toFixed(1)} /</span>
                  <input
                    type="number" min={1} step={10} value={targetDraft} autoFocus
                    onChange={(e) => setTargetDraft(e.target.value)}
                    onBlur={commitTarget}
                    onKeyDown={(e) => { if (e.key === "Enter") commitTarget(); }}
                    style={{ ...inputBase, width:80, padding:"3px 8px", fontSize:"0.82rem", fontFamily:"'JetBrains Mono',monospace" }}
                  />
                  <span style={{ fontSize:"0.78rem", color:"var(--text-dim)" }}>h</span>
                </span>
              ) : (
                <button
                  onClick={() => { setTargetDraft(String(target)); setEditingTarget(true); }}
                  title="Edit your target hours"
                  style={{ background:"none", border:"none", cursor:"pointer", fontFamily:"'JetBrains Mono',monospace", fontSize:"0.82rem", color:"var(--ink)" }}
                >
                  {totalHours.toFixed(1)} / {target}h ✎
                </button>
              )}
            </div>
            <div style={{ background:"var(--bg3)", borderRadius:100, height:10, overflow:"hidden", marginBottom:8 }}>
              <div style={{ width:`${progressPct}%`, height:"100%", background:"linear-gradient(90deg, var(--ink), var(--pass))", borderRadius:100, transition:"width 0.6s" }} />
            </div>
            <div style={{ fontSize:"0.78rem", color:"var(--text-mute)" }}>{Math.max(0, target - totalHours).toFixed(1)} hours remaining to target</div>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr", gap:20 }} className="db-grid">
            <style>{`@media(min-width:900px){.db-grid{grid-template-columns:1fr 1fr}}`}</style>

            {/* Hours by category */}
            <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:"var(--radius)", overflow:"hidden" }}>
              <div style={{ padding:"1rem 1.5rem", borderBottom:"1px solid var(--border)" }}>
                <span style={{ fontWeight:800, fontSize:"0.95rem" }}>Hours by Competency</span>
              </div>
              <div style={{ padding:"1rem 1.5rem", display:"flex", flexDirection:"column", gap:14 }}>
                {topCategories.length > 0 ? topCategories.map(([cat, hrs]) => {
                  const req = HOUR_REQUIREMENTS[cat] ?? 50;
                  const pct = Math.min((hrs / req) * 100, 100);
                  return (
                    <div key={cat}>
                      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                        <span style={{ fontSize:"0.82rem", fontWeight:600 }}>{cat}</span>
                        <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:"0.75rem", color:"var(--ink)" }}>{hrs}h / {req}h</span>
                      </div>
                      <div style={{ background:"var(--bg3)", borderRadius:100, height:5, overflow:"hidden" }}>
                        <div style={{ width:`${pct}%`, height:"100%", background: pct >= 100 ? "var(--pass)" : "var(--ink)", borderRadius:100, transition:"width 0.4s" }} />
                      </div>
                    </div>
                  );
                }) : (
                  <p style={{ fontSize:"0.875rem", color:"var(--text-mute)" }}>No entries yet. <Link href="/log" style={{ color:"var(--ink)" }}>Log some hours →</Link></p>
                )}
                <p style={{ fontSize:"0.7rem", color:"var(--text-mute)", marginTop:4, lineHeight:1.5 }}>
                  Targets shown are ApprenticeLog defaults for illustration — confirm the real hours with your training provider.
                </p>
              </div>
            </div>

            {/* Recorded sign-offs (real, from entries) */}
            <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:"var(--radius)", overflow:"hidden" }}>
              <div style={{ padding:"1rem 1.5rem", borderBottom:"1px solid var(--border)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontWeight:800, fontSize:"0.95rem" }}>Recorded Sign-offs</span>
                <span style={{ fontSize:"0.75rem", color:"var(--text-mute)" }}>{signedEntries.length} signed</span>
              </div>
              {signedEntries.length === 0 ? (
                <div style={{ padding:"1.5rem", fontSize:"0.85rem", color:"var(--text-mute)", lineHeight:1.6 }}>
                  No sign-offs yet. Once you&apos;ve logged work, a supervisor can review and sign it from the{" "}
                  <Link href="/supervisor" style={{ color:"var(--ink)" }}>Supervisor page →</Link>
                </div>
              ) : (
                <div>
                  {signedEntries.slice(0, 6).map((s, i) => (
                    <div key={s.id} style={{ padding:"14px 20px", borderBottom: i < Math.min(signedEntries.length, 6) - 1 ? "1px solid var(--border)" : "none", display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:12 }}>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:"0.85rem", fontWeight:600, marginBottom:3 }}>{s.task}</div>
                        <div style={{ fontSize:"0.75rem", color:"var(--text-mute)" }}>
                          Signed by {s.signedBy}{s.signedAt ? ` · ${formatDate(s.signedAt.split("T")[0])}` : ""}
                        </div>
                      </div>
                      <span style={{ flexShrink:0, fontSize:"0.7rem", fontWeight:700, padding:"3px 10px", borderRadius:100, background:"rgba(52,211,153,0.12)", color:"var(--pass)" }}>
                        ✓ {s.hours}h
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent entries */}
          <div style={{ background:"var(--surface)", border:"1px solid var(--border)", borderRadius:"var(--radius)", overflow:"hidden", marginTop:20 }}>
            <div style={{ padding:"1rem 1.5rem", borderBottom:"1px solid var(--border)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ fontWeight:800, fontSize:"0.95rem" }}>Recent Log Entries</span>
              <Link href="/log" style={{ color:"var(--ink)", textDecoration:"none", fontSize:"0.82rem", fontWeight:600 }}>Log More Hours →</Link>
            </div>
            {!loaded ? (
              <div style={{ padding:"2rem", textAlign:"center", color:"var(--text-mute)", fontSize:"0.875rem" }}>Loading…</div>
            ) : entries.length === 0 ? (
              <div style={{ padding:"2.5rem 2rem", textAlign:"center", color:"var(--text-mute)", fontSize:"0.9rem" }}>
                <p style={{ marginBottom:"0.5rem" }}>No entries yet.</p>
                <p><Link href="/log" style={{ color:"var(--ink)" }}>Log your first session →</Link></p>
              </div>
            ) : (
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%", borderCollapse:"collapse", minWidth:520 }}>
                  <thead>
                    <tr style={{ borderBottom:"1px solid var(--border)" }}>
                      {["Date","Task","Hours","Status"].map(h => (
                        <th key={h} style={{ padding:"10px 16px", textAlign:"left", fontSize:"0.72rem", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", color:"var(--text-mute)" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {entries.slice(0, 10).map((e) => (
                      <tr key={e.id} style={{ borderBottom:"1px solid var(--border)" }}>
                        <td style={{ padding:"12px 16px", fontSize:"0.82rem", color:"var(--text-dim)", whiteSpace:"nowrap" }}>{formatDate(e.date)}</td>
                        <td style={{ padding:"12px 16px", fontSize:"0.82rem", maxWidth:280 }}>
                          <div style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{e.task}</div>
                          <div style={{ fontSize:"0.7rem", color:"var(--text-mute)", marginTop:2 }}>{e.site}</div>
                        </td>
                        <td style={{ padding:"12px 16px", fontFamily:"'JetBrains Mono',monospace", fontSize:"0.82rem", color:"var(--ink)", fontWeight:700 }}>{e.hours}h</td>
                        <td style={{ padding:"12px 16px" }}>
                          <span style={{
                            fontSize:"0.7rem", fontWeight:700, padding:"3px 9px", borderRadius:100,
                            background: e.status === "signed" ? "rgba(52,211,153,0.12)" : "rgba(245,158,11,0.12)",
                            color: e.status === "signed" ? "var(--pass)" : "var(--warn)",
                          }}>
                            {e.status === "signed" ? "✓ Signed" : "● Pending"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
