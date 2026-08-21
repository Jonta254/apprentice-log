import "server-only";

type LogLevel = "info" | "warn" | "error";
type SafeFields = Record<string, string | number | boolean | null | undefined>;
const forbidden = /password|token|cookie|secret|evidence|task|notes|profile|description/i;

export function securityLog(level: LogLevel, event: string, fields: SafeFields = {}) {
  const safe = Object.fromEntries(Object.entries(fields).filter(([key]) => !forbidden.test(key)));
  const record = JSON.stringify({ timestamp: new Date().toISOString(), level, event, ...safe });
  if (level === "error") console.error(record); else if (level === "warn") console.warn(record); else console.info(record);
}
