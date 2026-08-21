"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  type LogEntry,
  CATEGORIES,
  loadEntries,
  saveEntries,
  loadTarget,
  newId,
  seedExamples,
  formatDate,
} from "../lib/logbook";

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

export default function LogPage() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [target, setTarget] = useState(800);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState({
    date: todayISO(),
    task: "",
    category: CATEGORIES[0] as string,
    site: "",
    hours: 4,
    notes: "",
  });
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setEntries(loadEntries());
      setTarget(loadTarget());
      setLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  function persist(updated: LogEntry[]) {
    setEntries(updated);
    saveEntries(updated);
  }

  function resetForm() {
    setForm({ date: todayISO(), task: "", category: CATEGORIES[0], site: "", hours: 4, notes: "" });
    setEditingId(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.task.trim() || !form.site.trim()) return;

    if (editingId) {
      // Editing changes the recorded work, so any existing sign-off is
      // withdrawn and the entry returns to pending for re-approval.
      persist(entries.map((en) => en.id === editingId ? {
        ...en,
        date: form.date,
        task: form.task.trim(),
        category: form.category,
        site: form.site.trim(),
        hours: form.hours,
        notes: form.notes.trim(),
        status: "pending",
        signedBy: undefined,
        signedAt: undefined,
        signNote: undefined,
      } : en));
    } else {
      const newEntry: LogEntry = {
        id: newId(),
        date: form.date,
        task: form.task.trim(),
        category: form.category,
        site: form.site.trim(),
        hours: form.hours,
        notes: form.notes.trim(),
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      persist([newEntry, ...entries]);
    }

    const msg = editingId ? "Entry updated." : "Entry logged — awaiting supervisor sign-off.";
    resetForm();
    setSubmitted(msg);
    setTimeout(() => setSubmitted(null), 3000);
  }

  function startEdit(entry: LogEntry) {
    setEditingId(entry.id);
    setSubmitted(null);
    setForm({ date: entry.date, task: entry.task, category: entry.category, site: entry.site, hours: entry.hours, notes: entry.notes });
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteEntry(id: string) {
    if (editingId === id) resetForm();
    persist(entries.filter((e) => e.id !== id));
  }

  function loadExamples() {
    persist([...seedExamples(), ...entries]);
  }

  const totalHours = entries.reduce((s, e) => s + e.hours, 0);
  const progressPct = target > 0 ? Math.min((totalHours / target) * 100, 100) : 0;
  const pendingCount = entries.filter((e) => e.status === "pending").length;
  const recent = entries.slice(0, 10);

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.75rem 1rem",
    borderRadius: "var(--radius-sm)",
    background: "var(--bg3)",
    border: "1px solid var(--border)",
    color: "var(--text)",
    fontSize: "0.9rem",
    outline: "none",
    transition: "border-color 0.2s",
    fontFamily: "inherit",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "0.78rem",
    fontWeight: 700,
    textTransform: "uppercase" as const,
    letterSpacing: "0.08em",
    color: "var(--text-dim)",
    marginBottom: "0.4rem",
  };

  return (
    <>
      {/* NAV */}
      <nav className="nav">
        <Link href="/" className="nav-logo">
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
            <rect width="34" height="34" rx="9" fill="url(#al-bg-log)"/>
            <path d="M11 24l6-14 6 14M13 20h8" stroke="url(#al-text-log)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <defs>
              <linearGradient id="al-bg-log" x1="0" y1="0" x2="34" y2="34"><stop offset="0%" stopColor="#061220"/><stop offset="100%" stopColor="#030810"/></linearGradient>
              <linearGradient id="al-text-log" x1="11" y1="10" x2="23" y2="24"><stop offset="0%" stopColor="#00C8FF"/><stop offset="100%" stopColor="#0090BB"/></linearGradient>
            </defs>
          </svg>
          <span className="nav-name">ApprenticeLog</span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
          <Link href="/" style={{ color: "var(--text-dim)", textDecoration: "none", fontSize: "0.875rem", fontWeight: 500 }}>Home</Link>
          <Link href="/log" style={{ color: "var(--ink)", textDecoration: "none", fontSize: "0.875rem", fontWeight: 700 }}>Log Hours</Link>
          <Link href="/dashboard" style={{ color: "var(--text-dim)", textDecoration: "none", fontSize: "0.875rem", fontWeight: 500 }}>Dashboard</Link>
          <Link href="/supervisor" style={{ color: "var(--text-dim)", textDecoration: "none", fontSize: "0.875rem", fontWeight: 500 }}>Supervisor</Link>
        </div>
      </nav>

      <main style={{ paddingTop: "5rem", minHeight: "100vh", background: "var(--bg)" }}>
        {/* PAGE HEADER */}
        <div style={{ background: "var(--bg2)", borderBottom: "1px solid var(--border)", padding: "2.5rem 2rem" }}>
          <div style={{ maxWidth: 1100, margin: "0 auto" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
              <span style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--ink)" }}>Hours Logging</span>
            </div>
            <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)", fontWeight: 900, letterSpacing: "-0.03em", marginBottom: "0.4rem" }}>
              Log Hours
            </h1>
            <p style={{ color: "var(--text-dim)", fontSize: "0.95rem" }}>
              Record your work sessions. Each entry is saved in your browser and marked pending until a supervisor signs it off.
            </p>
          </div>
        </div>

        {/* SPLIT LAYOUT */}
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem 2rem 4rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.5rem" }} className="log-split">
            <style>{`
              @media (min-width: 1024px) {
                .log-split { grid-template-columns: 3fr 2fr !important; }
              }
              input:focus, select:focus, textarea:focus {
                border-color: rgba(0,200,255,0.5) !important;
                box-shadow: 0 0 0 3px rgba(0,200,255,0.08);
              }
              .entry-card:hover { border-color: rgba(0,200,255,0.25) !important; }
              .entry-act { opacity: 0; transition: opacity 0.15s, color 0.15s; background:none; border:none; cursor:pointer; color:var(--text-mute); font-size:0.75rem; font-weight:600; padding:2px 6px; border-radius:6px; }
              .entry-card:hover .entry-act { opacity: 1; }
              .entry-act:hover { color: var(--ink); }
              .entry-del:hover { color: var(--warn); }
              @media (hover: none) { .entry-act { opacity: 1; } }
            `}</style>

            {/* LEFT: FORM */}
            <div>
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", overflow: "hidden" }}>
                <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border)", background: editingId ? "rgba(245,158,11,0.06)" : "rgba(0,200,255,0.05)" }}>
                  <div style={{ fontWeight: 800, fontSize: "1rem" }}>{editingId ? "Edit Log Entry" : "New Log Entry"}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-dim)", marginTop: "2px" }}>
                    {editingId ? "Editing withdraws any sign-off — the entry returns to pending." : "Fill in the details for your work session"}
                  </div>
                </div>

                {submitted && (
                  <div role="status" style={{ margin: "1rem 1.5rem 0", padding: "0.875rem 1.25rem", background: "rgba(52,211,153,0.1)", border: "1px solid rgba(52,211,153,0.3)", borderRadius: "var(--radius-sm)", color: "var(--pass)", fontWeight: 700, fontSize: "0.875rem" }}>
                    {submitted}
                  </div>
                )}

                <form onSubmit={handleSubmit} style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  {/* Date + Hours row */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                    <div>
                      <label style={labelStyle} htmlFor="f-date">Date</label>
                      <input
                        id="f-date"
                        type="date"
                        required
                        value={form.date}
                        max={todayISO()}
                        onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                        style={{ ...inputStyle, colorScheme: "dark" }}
                      />
                    </div>
                    <div>
                      <label style={labelStyle} htmlFor="f-hours">Hours Worked</label>
                      <input
                        id="f-hours"
                        type="number"
                        required
                        min={0.5}
                        max={16}
                        step={0.5}
                        value={form.hours}
                        onChange={(e) => setForm((f) => ({ ...f, hours: parseFloat(e.target.value) || 0 }))}
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  {/* Task */}
                  <div>
                    <label style={labelStyle} htmlFor="f-task">Task Description</label>
                    <textarea
                      id="f-task"
                      required
                      rows={2}
                      placeholder="Describe the work performed (e.g. Cable installation — conduit run, Level 3)"
                      value={form.task}
                      onChange={(e) => setForm((f) => ({ ...f, task: e.target.value }))}
                      style={{ ...inputStyle, resize: "vertical", minHeight: "72px" }}
                    />
                  </div>

                  {/* Category + Site row */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                    <div>
                      <label style={labelStyle} htmlFor="f-cat">Competency</label>
                      <select
                        id="f-cat"
                        required
                        value={form.category}
                        onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                        style={{ ...inputStyle, cursor: "pointer" }}
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle} htmlFor="f-site">Site / Location</label>
                      <input
                        id="f-site"
                        type="text"
                        required
                        placeholder="e.g. Commercial fit-out, CBD"
                        value={form.site}
                        onChange={(e) => setForm((f) => ({ ...f, site: e.target.value }))}
                        style={inputStyle}
                      />
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label style={labelStyle} htmlFor="f-notes">Notes <span style={{ fontWeight: 400, opacity: 0.6 }}>(optional)</span></label>
                    <textarea
                      id="f-notes"
                      rows={2}
                      placeholder="Any additional notes for your supervisor"
                      value={form.notes}
                      onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                      style={{ ...inputStyle, resize: "vertical", minHeight: "64px" }}
                    />
                  </div>

                  <div style={{ display: "flex", gap: "0.6rem", marginTop: "0.25rem", flexWrap: "wrap" }}>
                    <button type="submit" className="btn-primary" style={{ alignSelf: "flex-start" }}>
                      {editingId ? "Save Changes" : "Log Hours →"}
                    </button>
                    {editingId && (
                      <button type="button" className="btn-ghost" onClick={resetForm} style={{ alignSelf: "flex-start" }}>
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <p style={{ fontSize: "0.75rem", color: "var(--text-mute)", marginTop: "0.85rem", lineHeight: 1.6 }}>
                Your logbook is stored only in this browser on this device. Nothing is uploaded. Export a copy from the{" "}
                <Link href="/dashboard" style={{ color: "var(--ink)" }}>dashboard</Link> to keep a backup.
              </p>
            </div>

            {/* RIGHT: RECENT ENTRIES */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {/* Progress summary card */}
              <div style={{ background: "var(--surface)", border: "1px solid var(--border-ink)", borderRadius: "var(--radius)", padding: "1.25rem 1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-dim)" }}>Total Logged</span>
                  <span style={{ fontSize: "1.75rem", fontWeight: 900, color: "var(--ink)", letterSpacing: "-0.03em" }}>{totalHours.toFixed(1)} hrs</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", color: "var(--text-mute)", marginBottom: "0.5rem" }}>
                  <span>Progress to {target}h</span>
                  <span style={{ color: "var(--text-dim)", fontWeight: 600 }}>{progressPct.toFixed(1)}%</span>
                </div>
                <div style={{ background: "var(--bg3)", borderRadius: 100, height: 6, overflow: "hidden" }}>
                  <div style={{ width: `${progressPct}%`, height: "100%", background: "linear-gradient(90deg, var(--ink), var(--pass))", borderRadius: 100, transition: "width 0.4s" }} />
                </div>
                <div style={{ marginTop: "0.5rem", fontSize: "0.75rem", color: "var(--text-mute)" }}>
                  {Math.max(0, target - totalHours).toFixed(1)} hours remaining · {pendingCount} awaiting sign-off
                </div>
              </div>

              {/* Entries list */}
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", overflow: "hidden" }}>
                <div style={{ padding: "1rem 1.5rem", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 800, fontSize: "0.9rem" }}>Recent Entries</span>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-mute)" }}>{entries.length} total</span>
                </div>

                {!loaded ? (
                  <div style={{ padding: "2rem 1.5rem", textAlign: "center", color: "var(--text-mute)", fontSize: "0.875rem" }}>
                    Loading…
                  </div>
                ) : recent.length === 0 ? (
                  <div style={{ padding: "2rem 1.5rem", textAlign: "center", color: "var(--text-mute)", fontSize: "0.875rem" }}>
                    <p style={{ marginBottom: "1rem" }}>No entries yet. Log your first session using the form.</p>
                    <button onClick={loadExamples} className="btn-ghost" style={{ fontSize: "0.8rem", padding: "0.6rem 1.25rem" }}>
                      Load example entries
                    </button>
                    <p style={{ marginTop: "0.75rem", fontSize: "0.72rem", color: "var(--text-mute)" }}>
                      Adds four sample entries so you can try the tool. All start unsigned.
                    </p>
                  </div>
                ) : (
                  <div>
                    {recent.map((entry) => (
                      <div
                        key={entry.id}
                        className="entry-card"
                        style={{ padding: "0.875rem 1.25rem", borderBottom: "1px solid var(--border)", transition: "border-color 0.2s" }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.5rem", marginBottom: "0.4rem" }}>
                          <div style={{ fontSize: "0.875rem", fontWeight: 600, lineHeight: 1.35, flex: 1, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                            {entry.task}
                          </div>
                          <span style={{
                            flexShrink: 0,
                            fontSize: "0.7rem", fontWeight: 700,
                            padding: "2px 8px", borderRadius: 100,
                            background: entry.status === "signed" ? "rgba(52,211,153,0.15)" : "rgba(245,158,11,0.15)",
                            color: entry.status === "signed" ? "var(--pass)" : "var(--warn)",
                          }}>
                            {entry.status === "signed" ? "✓ Signed" : "● Pending"}
                          </span>
                        </div>
                        {entry.status === "signed" && entry.signedBy && (
                          <div style={{ fontSize: "0.72rem", color: "var(--pass)", marginBottom: "0.35rem" }}>
                            Signed by {entry.signedBy}{entry.signedAt ? ` · ${formatDate(entry.signedAt.split("T")[0])}` : ""}
                          </div>
                        )}
                        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "0.75rem", color: "var(--text-mute)" }}>{formatDate(entry.date)}</span>
                          <span style={{
                            fontSize: "0.7rem", fontWeight: 600, padding: "1px 7px", borderRadius: 100,
                            background: "rgba(0,200,255,0.1)", color: "var(--ink)", border: "1px solid rgba(0,200,255,0.2)",
                          }}>{entry.category}</span>
                          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--text-dim)", marginLeft: "auto" }}>{entry.hours}h</span>
                          <button
                            className="entry-act"
                            onClick={() => startEdit(entry)}
                            aria-label={`Edit entry: ${entry.task}`}
                          >
                            Edit
                          </button>
                          <button
                            className="entry-act entry-del"
                            onClick={() => deleteEntry(entry.id)}
                            aria-label={`Delete entry: ${entry.task}`}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ padding: "1rem 1.25rem", borderTop: entries.length > 0 ? "1px solid var(--border)" : undefined, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                  <Link href="/dashboard" style={{ color: "var(--ink)", textDecoration: "none", fontSize: "0.85rem", fontWeight: 600 }}>
                    View All in Dashboard →
                  </Link>
                  {entries.length > 0 && pendingCount > 0 && (
                    <Link href="/supervisor" style={{ color: "var(--text-dim)", textDecoration: "none", fontSize: "0.85rem", fontWeight: 600 }}>
                      Supervisor sign-off →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer style={{ borderTop: "1px solid var(--border)", padding: "2rem 1.5rem" }}>
        <div className="footer">
          <div className="footer-copy">ApprenticeLog · Built by Brian Josiah</div>
          <a href="https://josiah.rawsignal.dev" target="_blank" rel="noopener" className="footer-link">← Back to Portfolio</a>
        </div>
      </footer>
    </>
  );
}
