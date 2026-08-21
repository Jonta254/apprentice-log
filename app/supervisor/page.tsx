"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  type LogEntry,
  loadEntries,
  saveEntries,
  loadSupervisorName,
  saveSupervisorName,
  formatDate,
} from "../lib/logbook";

export default function SupervisorPage() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState("");
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setEntries(loadEntries());
      setName(loadSupervisorName());
      setLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  function persist(updated: LogEntry[]) {
    setEntries(updated);
    saveEntries(updated);
  }

  function signOff(id: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    saveSupervisorName(trimmed);
    const now = new Date().toISOString();
    persist(
      entries.map((e) =>
        e.id === id
          ? { ...e, status: "signed", signedBy: trimmed, signedAt: now, signNote: (noteById[id] || "").trim() || undefined }
          : e
      )
    );
    setNoteById((m) => {
      const next = { ...m };
      delete next[id];
      return next;
    });
    setConfirmId(null);
  }

  function revoke(id: string) {
    persist(
      entries.map((e) =>
        e.id === id ? { ...e, status: "pending", signedBy: undefined, signedAt: undefined, signNote: undefined } : e
      )
    );
  }

  const pending = entries.filter((e) => e.status === "pending");
  const signed = entries.filter((e) => e.status === "signed").sort((a, b) => (b.signedAt || "").localeCompare(a.signedAt || ""));

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.7rem 1rem",
    borderRadius: "var(--radius-sm)",
    background: "var(--bg3)",
    border: "1px solid var(--border)",
    color: "var(--text)",
    fontSize: "0.9rem",
    outline: "none",
    fontFamily: "inherit",
  };

  return (
    <>
      {/* NAV */}
      <nav className="nav">
        <Link href="/" className="nav-logo">
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
            <rect width="34" height="34" rx="9" fill="url(#al-bg-sup)"/>
            <path d="M11 24l6-14 6 14M13 20h8" stroke="url(#al-text-sup)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <defs>
              <linearGradient id="al-bg-sup" x1="0" y1="0" x2="34" y2="34"><stop offset="0%" stopColor="#061220"/><stop offset="100%" stopColor="#030810"/></linearGradient>
              <linearGradient id="al-text-sup" x1="11" y1="10" x2="23" y2="24"><stop offset="0%" stopColor="#00C8FF"/><stop offset="100%" stopColor="#0090BB"/></linearGradient>
            </defs>
          </svg>
          <span className="nav-name">ApprenticeLog</span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
          <Link href="/" style={{ color: "var(--text-dim)", textDecoration: "none", fontSize: "0.875rem", fontWeight: 500 }}>Home</Link>
          <Link href="/log" style={{ color: "var(--text-dim)", textDecoration: "none", fontSize: "0.875rem", fontWeight: 500 }}>Log Hours</Link>
          <Link href="/dashboard" style={{ color: "var(--text-dim)", textDecoration: "none", fontSize: "0.875rem", fontWeight: 500 }}>Dashboard</Link>
          <Link href="/supervisor" style={{ color: "var(--ink)", textDecoration: "none", fontSize: "0.875rem", fontWeight: 700 }}>Supervisor</Link>
        </div>
      </nav>

      <main style={{ paddingTop: "5rem", minHeight: "100vh", background: "var(--bg)" }}>
        {/* HEADER */}
        <div style={{ background: "var(--bg2)", borderBottom: "1px solid var(--border)", padding: "2.5rem 2rem" }}>
          <div style={{ maxWidth: 900, margin: "0 auto" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "var(--ink)", marginBottom: 6 }}>Supervisor Sign-off</div>
            <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)", fontWeight: 900, letterSpacing: "-0.03em", marginBottom: "0.4rem" }}>Review &amp; Sign Off</h1>
            <p style={{ color: "var(--text-dim)", fontSize: "0.95rem", maxWidth: 620 }}>
              Review the apprentice&apos;s pending entries on this device and sign off the work you supervised. Your name is recorded against each entry you approve.
            </p>
          </div>
        </div>

        <div style={{ maxWidth: 900, margin: "0 auto", padding: "2rem 2rem 4rem" }}>
          {/* Supervisor identity */}
          <div style={{ background: "var(--surface)", border: "1px solid var(--border-ink)", borderRadius: "var(--radius)", padding: "1.25rem 1.5rem", marginBottom: "1.75rem" }}>
            <label htmlFor="sup-name" style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-dim)", marginBottom: "0.5rem" }}>
              Your name (the supervising electrician)
            </label>
            <input
              id="sup-name"
              type="text"
              placeholder="e.g. your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => name.trim() && saveSupervisorName(name.trim())}
              style={{ ...inputStyle, maxWidth: 380 }}
            />
            <p style={{ fontSize: "0.72rem", color: "var(--text-mute)", marginTop: "0.6rem", lineHeight: 1.6 }}>
              Enter your own name — it is stamped onto each entry you sign as a record that you reviewed the work. Nothing is uploaded; it stays in this browser.
            </p>
          </div>

          {/* PENDING */}
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "1rem" }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>Pending sign-off</h2>
            <span style={{ fontSize: "0.8rem", color: "var(--text-mute)" }}>{pending.length} awaiting</span>
          </div>

          {!loaded ? (
            <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-mute)", fontSize: "0.9rem" }}>Loading…</div>
          ) : pending.length === 0 ? (
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "2.5rem 1.5rem", textAlign: "center", color: "var(--text-mute)", fontSize: "0.9rem" }}>
              <p>No entries are waiting for sign-off.</p>
              <p style={{ marginTop: "0.75rem" }}>
                <Link href="/log" style={{ color: "var(--ink)" }}>Log some hours →</Link>
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
              {pending.map((e) => (
                <div key={e.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "1.1rem 1.4rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "flex-start", flexWrap: "wrap" }}>
                    <div style={{ flex: "1 1 260px" }}>
                      <div style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: "0.4rem", lineHeight: 1.4 }}>{e.task}</div>
                      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center", marginBottom: e.notes ? "0.5rem" : 0 }}>
                        <span style={{ fontSize: "0.75rem", color: "var(--text-mute)" }}>{formatDate(e.date)}</span>
                        <span style={{ fontSize: "0.7rem", fontWeight: 600, padding: "1px 7px", borderRadius: 100, background: "rgba(0,200,255,0.1)", color: "var(--ink)", border: "1px solid rgba(0,200,255,0.2)" }}>{e.category}</span>
                        <span style={{ fontSize: "0.75rem", color: "var(--text-dim)" }}>{e.site}</span>
                        <span style={{ fontSize: "0.8rem", fontWeight: 800, color: "var(--ink)" }}>{e.hours}h</span>
                      </div>
                      {e.notes && <div style={{ fontSize: "0.8rem", color: "var(--text-dim)", fontStyle: "italic" }}>“{e.notes}”</div>}
                    </div>
                  </div>

                  {confirmId === e.id ? (
                    <div style={{ marginTop: "0.9rem", borderTop: "1px solid var(--border)", paddingTop: "0.9rem" }}>
                      <input
                        type="text"
                        placeholder="Optional note on the sign-off"
                        value={noteById[e.id] || ""}
                        onChange={(ev) => setNoteById((m) => ({ ...m, [e.id]: ev.target.value }))}
                        style={{ ...inputStyle, marginBottom: "0.7rem" }}
                      />
                      <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
                        <button
                          className="btn-primary"
                          style={{ fontSize: "0.82rem", padding: "0.6rem 1.3rem" }}
                          disabled={!name.trim()}
                          onClick={() => signOff(e.id)}
                        >
                          Confirm sign-off as {name.trim() || "…"}
                        </button>
                        <button className="btn-ghost" style={{ fontSize: "0.82rem", padding: "0.6rem 1.1rem" }} onClick={() => setConfirmId(null)}>
                          Cancel
                        </button>
                        {!name.trim() && <span style={{ fontSize: "0.75rem", color: "var(--warn)" }}>Enter your name above first.</span>}
                      </div>
                    </div>
                  ) : (
                    <div style={{ marginTop: "0.9rem" }}>
                      <button
                        className="btn-primary"
                        style={{ fontSize: "0.82rem", padding: "0.55rem 1.2rem" }}
                        onClick={() => setConfirmId(e.id)}
                      >
                        ✓ Sign off this entry
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* SIGNED */}
          {signed.length > 0 && (
            <>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "2.5rem 0 1rem" }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 800 }}>Signed off</h2>
                <span style={{ fontSize: "0.8rem", color: "var(--text-mute)" }}>{signed.length} total</span>
              </div>
              <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", overflow: "hidden" }}>
                {signed.map((e, i) => (
                  <div key={e.id} style={{ padding: "1rem 1.4rem", borderBottom: i < signed.length - 1 ? "1px solid var(--border)" : "none", display: "flex", justifyContent: "space-between", gap: "1rem", alignItems: "flex-start", flexWrap: "wrap" }}>
                    <div style={{ flex: "1 1 260px" }}>
                      <div style={{ fontSize: "0.88rem", fontWeight: 600, marginBottom: "0.25rem" }}>{e.task}</div>
                      <div style={{ fontSize: "0.75rem", color: "var(--pass)" }}>
                        Signed by {e.signedBy}{e.signedAt ? ` · ${formatDate(e.signedAt.split("T")[0])}` : ""}
                      </div>
                      {e.signNote && <div style={{ fontSize: "0.75rem", color: "var(--text-mute)", fontStyle: "italic", marginTop: "0.2rem" }}>“{e.signNote}”</div>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <span style={{ fontSize: "0.8rem", fontWeight: 800, color: "var(--text-dim)" }}>{e.hours}h</span>
                      <button onClick={() => revoke(e.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-mute)", fontSize: "0.75rem", fontWeight: 600 }}>
                        Undo
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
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
