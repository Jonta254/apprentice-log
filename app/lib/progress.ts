import type { AppDataEnvelope, WorkEntry } from "./data-model";
export function entryHours(entry: WorkEntry): number { return entry.durationMinutes / 60; }
export function totalHours(entries: WorkEntry[]): number { return entries.reduce((sum, entry) => sum + entryHours(entry), 0); }
export function approvedHours(entries: WorkEntry[]): number { return totalHours(entries.filter((entry) => entry.status === "approved")); }
export function progressPercent(data: AppDataEnvelope): number { return data.settings.targetHours <= 0 ? 0 : Math.min(100, Math.round((totalHours(data.entries) / data.settings.targetHours) * 100)); }
export function competencyHours(entries: WorkEntry[], competencyId: string): number { return entries.filter((entry) => entry.competencyIds.includes(competencyId)).reduce((sum, entry) => sum + entryHours(entry), 0); }
export function formatHours(hours: number): string { return `${hours.toFixed(hours % 1 ? 1 : 0)} h`; }
