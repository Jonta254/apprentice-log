import type { AppDataEnvelope, WorkEntry } from "./data-model";
export type ReportScope = "full" | "day";
export type ReportStatus = "all" | WorkEntry["status"];
/** Quote every field and neutralize formula-like text before CSV serialization.
 * JSON backup retains the exact original value. CSV is intended for reading in
 * spreadsheets, not as a lossless backup. */
export function csvCell(value: unknown): string {
  let text = String(value ?? "");
  if (typeof value === "string" && /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function localCalendarDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function displayReportDate(value: string): string {
  if (!value) return "Not set";
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return "Invalid date";
  return new Intl.DateTimeFormat("en-NZ", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}
export function entriesForReport(entries: WorkEntry[], scope: ReportScope, day: string, status: ReportStatus): WorkEntry[] { return entries.filter((entry) => scope === "day" ? entry.workDate === day : true).filter((entry) => status === "all" ? true : entry.status === status).toSorted((a,b) => b.workDate.localeCompare(a.workDate) || a.reference.localeCompare(b.reference)); }
export function reportCompetencyTotals(data: AppDataEnvelope, entries: WorkEntry[]) { const framework=data.frameworks.find((item)=>item.active)??data.frameworks[0]; return (framework?.competencies??[]).filter((item)=>item.active).map((competency)=>{const supporting=entries.filter((entry)=>entry.competencyIds.includes(competency.id));return{id:competency.id,code:competency.code,title:competency.title,entryCount:supporting.length,minutes:supporting.reduce((sum,entry)=>sum+entry.durationMinutes,0)}}).filter((item)=>item.entryCount>0); }
export function reportDateRange(entries: WorkEntry[]): string { if(!entries.length)return "No entries in this selection";const dates=entries.map((entry)=>entry.workDate).toSorted();return dates[0]===dates.at(-1)?dates[0]:`${dates[0]} to ${dates.at(-1)}`; }
