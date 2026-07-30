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

export const STORAGE_KEY = "al_logs";
export const SUPERVISOR_KEY = "al_supervisor_name";
export const TARGET_KEY = "al_target_hours";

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
