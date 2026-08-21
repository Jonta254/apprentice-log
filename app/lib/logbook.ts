"use client";

import {
  ELECTRICAL_FRAMEWORK,
  EMPTY_PROFILE as EMPTY_APP_PROFILE,
  createId,
  entryReference,
  type ApprenticeProfile,
  type WorkEntry,
} from "./data-model";
import { loadData, saveData, type DataIssue } from "./data-store";
import { approveEntry, editEntry } from "./entry-transitions";

export type LogEntry = {
  id: string;
  date: string;
  task: string;
  category: string;
  site: string;
  hours: number;
  notes: string;
  status: "pending" | "signed";
  signedBy?: string;
  signedAt?: string;
  signNote?: string;
  createdAt: string;
};

export type Profile = {
  name: string;
  trade: string;
  employer: string;
  provider: string;
  qualification: string;
  startDate: string;
};

export const STORAGE_KEY = "al_logs";
export const SUPERVISOR_KEY = "al_supervisor_name";
export const TARGET_KEY = "al_target_hours";
export const PROFILE_KEY = "al_profile";

export const EMPTY_PROFILE: Profile = {
  name: "", trade: "", employer: "", provider: "", qualification: "", startDate: "",
};

export const CATEGORIES = ELECTRICAL_FRAMEWORK.competencies.map((item) => item.title);

export const HOUR_REQUIREMENTS: Record<string, number> = Object.fromEntries(
  ELECTRICAL_FRAMEWORK.competencies.map((item) => [item.title, item.guidanceHours ?? 0]),
);

export const DEFAULT_TARGET = 800;

export const EXAMPLE_ENTRIES: Omit<LogEntry, "id" | "createdAt">[] = [
  { date: "2026-07-07", task: "Cable installation — conduit run, Level 3", category: "Cable Management", site: "Commercial fit-out", hours: 6.5, notes: "", status: "pending" },
  { date: "2026-07-08", task: "Switchboard wiring — main distribution board", category: "Switchboard & Distribution", site: "Commercial fit-out", hours: 4, notes: "Worked alongside licensed electrician", status: "pending" },
  { date: "2026-07-09", task: "Testing and tagging — portable appliances", category: "Testing & Commissioning", site: "Office fit-out", hours: 3.5, notes: "", status: "pending" },
  { date: "2026-07-10", task: "Motor circuit installation — 3 phase", category: "Motor Circuits", site: "Industrial site", hours: 5, notes: "First 3-phase install", status: "pending" },
];

function emitDataStatus(issue?: DataIssue) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("apprentice-log:data-status", { detail: issue ?? null }));
}

function toLegacyEntry(entry: WorkEntry): LogEntry {
  const approval = [...entry.reviews].reverse().find((review) => review.decision === "approved");
  return {
    id: entry.id,
    date: entry.workDate,
    task: entry.task,
    category: entry.category,
    site: entry.site,
    hours: entry.durationMinutes / 60,
    notes: entry.notes,
    status: entry.status === "approved" ? "signed" : "pending",
    signedBy: approval?.reviewerName,
    signedAt: approval?.reviewedAt,
    signNote: approval?.note,
    createdAt: entry.createdAt,
  };
}

function sameContent(entry: WorkEntry, legacy: LogEntry): boolean {
  return entry.workDate === legacy.date && entry.task === legacy.task && entry.category === legacy.category &&
    entry.site === legacy.site && entry.durationMinutes === legacy.hours * 60 && entry.notes === legacy.notes;
}

function fromLegacyEntry(legacy: LogEntry, existing?: WorkEntry): WorkEntry {
  const now = new Date().toISOString();
  const competency = ELECTRICAL_FRAMEWORK.competencies.find((item) => item.title === legacy.category);
  const patch = {
    workDate: legacy.date,
    task: legacy.task,
    category: legacy.category,
    site: legacy.site,
    durationMinutes: legacy.hours * 60,
    notes: legacy.notes,
    competencyIds: competency ? [competency.id] : [],
  };
  let entry: WorkEntry = existing
    ? sameContent(existing, legacy) ? existing : editEntry(existing, patch, now)
    : {
        id: legacy.id,
        reference: entryReference(legacy.id),
        ...patch,
        classification: "on-the-job",
        responsibility: "",
        methods: "",
        safety: "",
        learning: "",
        challenge: "",
        resolution: "",
        improvement: "",
        supportRequired: false,
        evidence: [],
        status: "submitted",
        contentVersion: 1,
        history: [{ id: createId("history"), action: "created", toStatus: "submitted", occurredAt: legacy.createdAt, contentVersion: 1 }],
        reviews: [],
        createdAt: legacy.createdAt,
        updatedAt: legacy.createdAt,
      };
  if (legacy.status === "signed" && entry.status !== "approved") {
    entry = approveEntry(entry, legacy.signedBy || "Local supervisor", legacy.signNote || "", legacy.signedAt || now);
  }
  return entry;
}

export function loadEntries(): LogEntry[] {
  if (typeof window === "undefined") return [];
  const result = loadData(window.localStorage);
  if (!result.data) {
    emitDataStatus(result.issue);
    return result.lastValid?.entries.map(toLegacyEntry) ?? [];
  }
  return result.data.entries.map(toLegacyEntry);
}

export function saveEntries(entries: LogEntry[]): void {
  if (typeof window === "undefined") return;
  const result = loadData(window.localStorage);
  if (!result.data) { emitDataStatus(result.issue); return; }
  const byId = new Map(result.data.entries.map((entry) => [entry.id, entry]));
  const saved = saveData(window.localStorage, {
    ...result.data,
    entries: entries.map((entry) => fromLegacyEntry(entry, byId.get(entry.id))),
  });
  emitDataStatus(saved.ok ? undefined : saved.issue);
}

export function loadSupervisorName(): string {
  if (typeof window === "undefined") return "";
  return loadData(window.localStorage).data?.settings.supervisorPreviewName ?? "";
}

export function saveSupervisorName(name: string): void {
  if (typeof window === "undefined") return;
  const result = loadData(window.localStorage);
  if (!result.data) { emitDataStatus(result.issue); return; }
  const saved = saveData(window.localStorage, { ...result.data, settings: { ...result.data.settings, supervisorPreviewName: name } });
  emitDataStatus(saved.ok ? undefined : saved.issue);
}

export function loadProfile(): Profile {
  if (typeof window === "undefined") return { ...EMPTY_PROFILE };
  const profile = loadData(window.localStorage).data?.profile ?? EMPTY_APP_PROFILE;
  return { name: profile.name, trade: profile.trade, employer: profile.employer, provider: profile.provider, qualification: profile.qualification, startDate: profile.startDate };
}

export function saveProfile(profile: Profile): void {
  if (typeof window === "undefined") return;
  const result = loadData(window.localStorage);
  if (!result.data) { emitDataStatus(result.issue); return; }
  const nextProfile: ApprenticeProfile = { ...result.data.profile, ...profile };
  const saved = saveData(window.localStorage, { ...result.data, profile: nextProfile });
  emitDataStatus(saved.ok ? undefined : saved.issue);
}

export function loadTarget(): number {
  if (typeof window === "undefined") return DEFAULT_TARGET;
  return loadData(window.localStorage).data?.settings.targetHours ?? DEFAULT_TARGET;
}

export function saveTarget(hours: number): void {
  if (typeof window === "undefined") return;
  const result = loadData(window.localStorage);
  if (!result.data) { emitDataStatus(result.issue); return; }
  const saved = saveData(window.localStorage, { ...result.data, settings: { ...result.data.settings, targetHours: hours } });
  emitDataStatus(saved.ok ? undefined : saved.issue);
}

export function newId(): string {
  return createId("entry");
}

export function seedExamples(): LogEntry[] {
  const now = Date.now();
  return EXAMPLE_ENTRIES.map((entry, index) => ({
    ...entry,
    id: newId(),
    createdAt: new Date(now - (EXAMPLE_ENTRIES.length - index) * 1000).toISOString(),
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
// HTML with inline styles â€” no external assets.
export function buildPrintHtml(profile: Profile, entries: LogEntry[], target: number): string {
  const esc = (v: string | number) =>
    String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const total = entries.reduce((s, e) => s + e.hours, 0);
  const signed = entries.filter((e) => e.status === "signed").reduce((s, e) => s + e.hours, 0);

  const byCat: Record<string, number> = {};
  for (const e of entries) byCat[e.category] = (byCat[e.category] ?? 0) + e.hours;

  const detail = (label: string, value: string) =>
    `<tr><th>${esc(label)}</th><td>${value ? esc(value) : '<span class="muted">â€”</span>'}</td></tr>`;

  const rows = sorted.length
    ? sorted.map((e) => `
      <tr>
        <td class="nowrap">${esc(formatDate(e.date))}</td>
        <td>${esc(e.task)}${e.notes ? `<div class="note">${esc(e.notes)}</div>` : ""}</td>
        <td>${esc(e.category)}</td>
        <td>${esc(e.site)}</td>
        <td class="num">${esc(e.hours)}</td>
        <td>${e.status === "signed"
          ? `Signed<div class="note">${esc(e.signedBy || "")}${e.signedAt ? ` Â· ${esc(formatDate(e.signedAt.split("T")[0]))}` : ""}</div>`
          : "Pending"}</td>
      </tr>`).join("")
    : `<tr><td colspan="6" class="muted center">No entries recorded.</td></tr>`;

  const catRows = Object.entries(byCat)
    .sort(([, a], [, b]) => b - a)
    .map(([c, h]) => `<tr><td>${esc(c)}</td><td class="num">${esc(h)}</td></tr>`)
    .join("");

  const generated = new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

  return `<!doctype html><html><head><meta charset="utf-8"><title>Apprenticeship Logbook${profile.name ? " â€” " + esc(profile.name) : ""}</title>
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

  <p class="foot">Generated by ApprenticeLog â€” an independent tool, not affiliated with any training authority. Confirm accepted formats with your training provider before submitting.</p>
</body></html>`;
}

