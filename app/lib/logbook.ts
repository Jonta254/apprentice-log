"use client";

// Shared logbook data model + localStorage helpers.
// Everything lives in the visitor's own browser — nothing is sent anywhere.

export type LogEntry = {
  id: string;
  date: string;          // ISO yyyy-mm-dd (the day the work was done)
  task: string;
  category: string;
  site: string;
  hours: number;
  notes: string;
  status: "pending" | "signed";
  signedBy?: string;     // real name entered by the supervisor who signed off
  signedAt?: string;     // ISO timestamp of the sign-off
  signNote?: string;     // optional note from the supervisor
  createdAt: string;
};

export type Profile = {
  name: string;
  trade: string;
  employer: string;
  provider: string;       // training provider / RTO / TAFE / college
  qualification: string;  // e.g. qualification code + title
  startDate: string;      // ISO yyyy-mm-dd — apprenticeship commencement
};

export const STORAGE_KEY = "al_logs";
export const SUPERVISOR_KEY = "al_supervisor_name";
export const TARGET_KEY = "al_target_hours";
export const PROFILE_KEY = "al_profile";

export const EMPTY_PROFILE: Profile = {
  name: "", trade: "", employer: "", provider: "", qualification: "", startDate: "",
};

export const CATEGORIES = [
  "Electrical Installation",
  "Switchboard & Distribution",
  "Cable Management",
  "Testing & Commissioning",
  "Fault Finding",
  "Motor Circuits",
  "Lighting Systems",
  "Safety & Compliance",
] as const;

// Indicative hours-per-competency for the progress bars. These are the app's
// own default targets, adjustable — not a claim about any specific authority's
// requirements. Always confirm the real figures with your training provider.
export const HOUR_REQUIREMENTS: Record<string, number> = {
  "Electrical Installation": 200,
  "Switchboard & Distribution": 150,
  "Cable Management": 120,
  "Testing & Commissioning": 100,
  "Fault Finding": 80,
  "Motor Circuits": 80,
  "Lighting Systems": 40,
  "Safety & Compliance": 30,
};

export const DEFAULT_TARGET = 800;

// Opt-in illustrative data. All entries are unsigned — no fabricated
// supervisor. The user loads these deliberately to explore the tool, then can
// sign them off themselves from the Supervisor page.
export const EXAMPLE_ENTRIES: Omit<LogEntry, "id" | "createdAt">[] = [
  { date: "2026-07-07", task: "Cable installation — conduit run, Level 3", category: "Cable Management", site: "Commercial fit-out", hours: 6.5, notes: "", status: "pending" },
  { date: "2026-07-08", task: "Switchboard wiring — main distribution board", category: "Switchboard & Distribution", site: "Commercial fit-out", hours: 4, notes: "Worked alongside licensed electrician", status: "pending" },
  { date: "2026-07-09", task: "Testing and tagging — portable appliances", category: "Testing & Commissioning", site: "Office fit-out", hours: 3.5, notes: "", status: "pending" },
  { date: "2026-07-10", task: "Motor circuit installation — 3 phase", category: "Motor Circuits", site: "Industrial site", hours: 5, notes: "First 3-phase install", status: "pending" },
];

export function loadEntries(): LogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LogEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveEntries(entries: LogEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* storage full or unavailable — nothing else to do locally */
  }
}

export function loadSupervisorName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(SUPERVISOR_KEY) || "";
}

export function saveSupervisorName(name: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SUPERVISOR_KEY, name);
}

export function loadProfile(): Profile {
  if (typeof window === "undefined") return { ...EMPTY_PROFILE };
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...EMPTY_PROFILE };
    return { ...EMPTY_PROFILE, ...(JSON.parse(raw) as Partial<Profile>) };
  } catch {
    return { ...EMPTY_PROFILE };
  }
}

export function saveProfile(p: Profile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
}

export function loadTarget(): number {
  if (typeof window === "undefined") return DEFAULT_TARGET;
  const raw = localStorage.getItem(TARGET_KEY);
  const n = raw ? parseFloat(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_TARGET;
}

export function saveTarget(hours: number): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TARGET_KEY, String(hours));
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function seedExamples(): LogEntry[] {
  const now = Date.now();
  return EXAMPLE_ENTRIES.map((e, i) => ({
    ...e,
    id: newId(),
    createdAt: new Date(now - (EXAMPLE_ENTRIES.length - i) * 1000).toISOString(),
  }));
}

export function formatDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mi = parseInt(m) - 1;
  if (!months[mi]) return iso;
  return `${parseInt(d)} ${months[mi]} ${y}`;
}

export function toCsv(entries: LogEntry[]): string {
  const headers = ["Date", "Task", "Competency", "Site", "Hours", "Status", "Signed by", "Signed at", "Supervisor note", "Apprentice note"];
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = entries.map((e) =>
    [e.date, e.task, e.category, e.site, e.hours, e.status, e.signedBy ?? "", e.signedAt ?? "", e.signNote ?? "", e.notes].map(esc).join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

// Builds a clean, print-ready logbook document (white page, black text) suitable
// for saving as PDF or printing to hand to a training provider. Self-contained
// HTML with inline styles — no external assets.
export function buildPrintHtml(profile: Profile, entries: LogEntry[], target: number): string {
  const esc = (v: string | number) =>
    String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const total = entries.reduce((s, e) => s + e.hours, 0);
  const signed = entries.filter((e) => e.status === "signed").reduce((s, e) => s + e.hours, 0);

  const byCat: Record<string, number> = {};
  for (const e of entries) byCat[e.category] = (byCat[e.category] ?? 0) + e.hours;

  const detail = (label: string, value: string) =>
    `<tr><th>${esc(label)}</th><td>${value ? esc(value) : '<span class="muted">—</span>'}</td></tr>`;

  const rows = sorted.length
    ? sorted.map((e) => `
      <tr>
        <td class="nowrap">${esc(formatDate(e.date))}</td>
        <td>${esc(e.task)}${e.notes ? `<div class="note">${esc(e.notes)}</div>` : ""}</td>
        <td>${esc(e.category)}</td>
        <td>${esc(e.site)}</td>
        <td class="num">${esc(e.hours)}</td>
        <td>${e.status === "signed"
          ? `Signed<div class="note">${esc(e.signedBy || "")}${e.signedAt ? ` · ${esc(formatDate(e.signedAt.split("T")[0]))}` : ""}</div>`
          : "Pending"}</td>
      </tr>`).join("")
    : `<tr><td colspan="6" class="muted center">No entries recorded.</td></tr>`;

  const catRows = Object.entries(byCat)
    .sort(([, a], [, b]) => b - a)
    .map(([c, h]) => `<tr><td>${esc(c)}</td><td class="num">${esc(h)}</td></tr>`)
    .join("");

  const generated = new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

  return `<!doctype html><html><head><meta charset="utf-8"><title>Apprenticeship Logbook${profile.name ? " — " + esc(profile.name) : ""}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #14181f; margin: 32px; font-size: 12px; line-height: 1.5; }
  h1 { font-size: 20px; margin: 0 0 2px; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.06em; color: #33455a; border-bottom: 2px solid #0090bb; padding-bottom: 4px; margin: 26px 0 10px; }
  .sub { color: #55636f; margin: 0 0 18px; }
  table { width: 100%; border-collapse: collapse; }
  .kv th { text-align: left; width: 160px; color: #55636f; font-weight: 700; padding: 3px 8px 3px 0; vertical-align: top; }
  .kv td { padding: 3px 0; }
  .grid table th, .grid table td, .data th, .data td { border: 1px solid #d3dae1; padding: 6px 8px; text-align: left; vertical-align: top; }
  .data th { background: #eef4f8; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
  .num { text-align: right; white-space: nowrap; }
  .nowrap { white-space: nowrap; }
  .note { color: #6a7580; font-size: 10.5px; margin-top: 2px; }
  .muted { color: #98a2ad; }
  .center { text-align: center; }
  .summary { display: flex; gap: 26px; margin: 6px 0 4px; }
  .summary div span { display: block; font-size: 20px; font-weight: 800; color: #0b1620; }
  .summary div small { color: #55636f; text-transform: uppercase; letter-spacing: 0.05em; font-size: 10px; }
  .cols { display: flex; gap: 28px; align-items: flex-start; }
  .cols > * { flex: 1; }
  .sign { margin-top: 8px; }
  .sign .line { border-top: 1px solid #14181f; margin-top: 34px; padding-top: 4px; color: #55636f; }
  .foot { margin-top: 26px; color: #98a2ad; font-size: 10px; border-top: 1px solid #e0e6ec; padding-top: 8px; }
  @media print { body { margin: 12mm; } h2 { break-after: avoid; } tr { break-inside: avoid; } }
</style></head><body>
  <h1>Apprenticeship Logbook</h1>
  <p class="sub">Record of on-the-job training hours and supervisor sign-offs${profile.name ? " for " + esc(profile.name) : ""}. Generated ${esc(generated)}.</p>

  <h2>Apprentice details</h2>
  <table class="kv">
    ${detail("Name", profile.name)}
    ${detail("Trade", profile.trade)}
    ${detail("Qualification", profile.qualification)}
    ${detail("Employer", profile.employer)}
    ${detail("Training provider", profile.provider)}
    ${detail("Commenced", profile.startDate ? formatDate(profile.startDate) : "")}
  </table>

  <h2>Summary</h2>
  <div class="summary">
    <div><span>${total.toFixed(1)}h</span><small>Total logged</small></div>
    <div><span>${signed.toFixed(1)}h</span><small>Signed off</small></div>
    <div><span>${target}h</span><small>Target</small></div>
    <div><span>${target > 0 ? Math.min((total / target) * 100, 100).toFixed(1) : "0"}%</span><small>To target</small></div>
  </div>

  <h2>Recorded hours</h2>
  <table class="data">
    <thead><tr><th>Date</th><th>Task</th><th>Competency</th><th>Site</th><th class="num">Hours</th><th>Sign-off</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>

  ${catRows ? `<h2>Hours by competency</h2><div class="grid"><table><thead><tr><th>Competency</th><th class="num">Hours</th></tr></thead><tbody>${catRows}</tbody></table></div>` : ""}

  <h2>Declaration</h2>
  <div class="cols">
    <div class="sign">
      <p>I declare that the hours recorded above are a true account of work I performed.</p>
      <div class="line">Apprentice signature &amp; date</div>
    </div>
    <div class="sign">
      <p>I confirm I supervised the signed-off entries above.</p>
      <div class="line">Supervisor signature &amp; date</div>
    </div>
  </div>

  <p class="foot">Generated by ApprenticeLog — an independent tool, not affiliated with any training authority. Confirm accepted formats with your training provider before submitting.</p>
</body></html>`;
}
