import {
  DATA_SCHEMA_VERSION,
  ELECTRICAL_FRAMEWORK,
  EMPTY_PROFILE,
  createEmptyEnvelope,
  createId,
  entryReference,
  type ReviewRecord,
  type AppDataEnvelope,
  type ApprenticeProfile,
  type EntryStatus,
  type StatusHistoryEvent,
  type WorkEntry,
} from "./data-model";

export const DATA_KEY = "apprentice_log_data_v1";
export const SNAPSHOT_KEY = "apprentice_log_last_valid_v1";
export const LEGACY_KEYS = {
  entries: "al_logs",
  profile: "al_profile",
  target: "al_target_hours",
  supervisor: "al_supervisor_name",
} as const;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// Access the storage getter inside the guarded operations, not before them.
// Browsers may throw a SecurityError even when retrieving window.localStorage.
export const browserStorage: StorageLike = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
};

export type DataIssue = {
  code: "corrupt" | "unsupported-version" | "invalid-record" | "save-failed" | "storage-unavailable";
  message: string;
  details?: string[];
};

export type DataLoadResult =
  | { status: "ready" | "migrated" | "empty"; data: AppDataEnvelope; issue?: undefined; raw?: undefined }
  | {
      status: "recovery-required";
      data: null;
      issue: DataIssue;
      raw: string;
      lastValid: AppDataEnvelope | null;
    };

export type SaveResult =
  | { ok: true; data: AppDataEnvelope }
  | { ok: false; data: AppDataEnvelope; issue: DataIssue };

export type ImportPreview =
  | {
      ok: true;
      data: AppDataEnvelope;
      summary: { entries: number; approved: number; duplicates: number; profileName: string };
      duplicateIds: string[];
    }
  | { ok: false; issue: DataIssue; raw: string };

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isIsoDate(value: unknown): value is string {
  return isString(value) && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isIsoTimestamp(value: unknown): value is string {
  return isString(value) && Number.isFinite(Date.parse(value));
}

function readJson(raw: string): { ok: true; value: unknown } | { ok: false; message: string } {
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "The stored JSON could not be read.",
    };
  }
}

function normaliseProfile(value: unknown): ApprenticeProfile | null {
  if (!isRecord(value)) return null;
  const profile: ApprenticeProfile = {
    ...EMPTY_PROFILE,
    name: isString(value.name) ? value.name : "",
    trade: isString(value.trade) ? value.trade : "",
    employer: isString(value.employer) ? value.employer : "",
    provider: isString(value.provider) ? value.provider : "",
    qualification: isString(value.qualification) ? value.qualification : "",
    startDate: isString(value.startDate) ? value.startDate : "",
    apprenticeReference: isString(value.apprenticeReference) ? value.apprenticeReference : "",
  };
  return profile;
}

function normaliseStatus(value: unknown): EntryStatus | null {
  if (value === "draft" || value === "submitted" || value === "returned" || value === "approved") return value;
  if (value === "pending") return "submitted";
  if (value === "signed") return "approved";
  return null;
}

function historyFromLegacy(
  status: EntryStatus,
  createdAt: string,
  signedBy?: string,
  signedAt?: string,
  signNote?: string,
): StatusHistoryEvent[] {
  const history: StatusHistoryEvent[] = [
    {
      id: createId("history"),
      action: "created",
      toStatus: "submitted",
      occurredAt: createdAt,
      contentVersion: 1,
    },
  ];
  if (status === "approved") {
    history.push({
      id: createId("history"),
      action: "approved",
      fromStatus: "submitted",
      toStatus: "approved",
      occurredAt: signedAt ?? createdAt,
      actorName: signedBy,
      note: signNote,
      contentVersion: 1,
    });
  }
  return history;
}

function normaliseEntry(value: unknown, index: number): { entry: WorkEntry | null; errors: string[] } {
  if (!isRecord(value)) return { entry: null, errors: [`Entry ${index + 1} is not an object.`] };
  const errors: string[] = [];
  const id = isString(value.id) && value.id.trim() ? value.id : "";
  const workDate = isIsoDate(value.workDate) ? value.workDate : isIsoDate(value.date) ? value.date : "";
  const task = isString(value.task) ? value.task.trim() : "";
  const site = isString(value.site) ? value.site.trim() : "";
  const legacyHours = typeof value.hours === "number" ? value.hours : NaN;
  const durationMinutes =
    typeof value.durationMinutes === "number" ? value.durationMinutes : Number.isFinite(legacyHours) ? legacyHours * 60 : NaN;
  const status = normaliseStatus(value.status);
  const createdAt = isIsoTimestamp(value.createdAt) ? value.createdAt : "";

  if (!id) errors.push(`Entry ${index + 1} has no stable id.`);
  if (!workDate) errors.push(`Entry ${index + 1} has an invalid work date.`);
  if (!task) errors.push(`Entry ${index + 1} has no task description.`);
  if (!site) errors.push(`Entry ${index + 1} has no site or workplace.`);
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || durationMinutes > 24 * 60) {
    errors.push(`Entry ${index + 1} has an invalid duration.`);
  }
  if (!status) errors.push(`Entry ${index + 1} has an unsupported status.`);
  if (!createdAt) errors.push(`Entry ${index + 1} has an invalid creation timestamp.`);
  if (errors.length || !status) return { entry: null, errors };

  const category = isString(value.category) && value.category.trim() ? value.category.trim() : "Uncategorised";
  const matchingCompetency = ELECTRICAL_FRAMEWORK.competencies.find((item) => item.title === category);
  const contentVersion =
    typeof value.contentVersion === "number" && Number.isInteger(value.contentVersion) && value.contentVersion > 0
      ? value.contentVersion
      : 1;
  const signedBy = isString(value.signedBy) ? value.signedBy : undefined;
  const signedAt = isIsoTimestamp(value.signedAt) ? value.signedAt : undefined;
  const signNote = isString(value.signNote) ? value.signNote : undefined;
  const updatedAt = isIsoTimestamp(value.updatedAt) ? value.updatedAt : signedAt ?? createdAt;

  const history = Array.isArray(value.history)
    ? value.history.filter(isRecord).flatMap((item) => {
        const toStatus = normaliseStatus(item.toStatus);
        const occurredAt = isIsoTimestamp(item.occurredAt) ? item.occurredAt : null;
        if (!toStatus || !occurredAt || !isString(item.id) || !isString(item.action)) return [];
        return [{
          id: item.id,
          action: item.action as StatusHistoryEvent["action"],
          fromStatus: normaliseStatus(item.fromStatus) ?? undefined,
          toStatus,
          occurredAt,
          actorName: isString(item.actorName) ? item.actorName : undefined,
          note: isString(item.note) ? item.note : undefined,
          contentVersion:
            typeof item.contentVersion === "number" ? item.contentVersion : contentVersion,
        }];
      })
    : historyFromLegacy(status, createdAt, signedBy, signedAt, signNote);

  const reviews = Array.isArray(value.reviews)
    ? value.reviews.filter(isRecord).flatMap((item) => {
        if (!isString(item.id) || !isString(item.reviewerName) || !isIsoTimestamp(item.reviewedAt)) return [];
        if (item.decision !== "approved" && item.decision !== "returned" && item.decision !== "revoked") return [];
        return [{
          id: item.id,
          decision: item.decision as ReviewRecord["decision"],
          reviewerName: item.reviewerName,
          note: isString(item.note) ? item.note : undefined,
          reviewedAt: item.reviewedAt,
          contentVersion: typeof item.contentVersion === "number" ? item.contentVersion : contentVersion,
        }];
      })
    : status === "approved" && signedBy
      ? [{
          id: createId("review"),
          decision: "approved" as const,
          reviewerName: signedBy,
          note: signNote,
          reviewedAt: signedAt ?? createdAt,
          contentVersion: 1,
        }]
      : [];

  return {
    errors: [],
    entry: {
      id,
      reference: isString(value.reference) && value.reference ? value.reference : entryReference(id),
      workDate,
      task,
      site,
      durationMinutes,
      category,
      classification:
        value.classification === "off-the-job" || value.classification === "custom"
          ? value.classification
          : "on-the-job",
      responsibility: isString(value.responsibility) ? value.responsibility : "",
      methods: isString(value.methods) ? value.methods : "",
      safety: isString(value.safety) ? value.safety : "",
      learning: isString(value.learning) ? value.learning : "",
      challenge: isString(value.challenge) ? value.challenge : "",
      resolution: isString(value.resolution) ? value.resolution : "",
      improvement: isString(value.improvement) ? value.improvement : "",
      supportRequired: value.supportRequired === true,
      notes: isString(value.notes) ? value.notes : "",
      competencyIds: Array.isArray(value.competencyIds)
        ? value.competencyIds.filter(isString)
        : matchingCompetency ? [matchingCompetency.id] : [],
      evidence: Array.isArray(value.evidence) ? value.evidence.filter(isRecord).flatMap((item) => {
        if (!isString(item.id) || !isString(item.title) || !isIsoDate(item.evidenceDate)) return [];
        const type = item.type;
        if (type !== "photo" && type !== "document" && type !== "drawing" && type !== "link" && type !== "other") return [];
        return [{
          id: item.id,
          type,
          title: item.title,
          description: isString(item.description) ? item.description : undefined,
          reference: isString(item.reference) ? item.reference : undefined,
          evidenceDate: item.evidenceDate,
          createdAt: isIsoTimestamp(item.createdAt) ? item.createdAt : createdAt,
          localOnly: true as const,
        }];
      }) : [],
      status,
      contentVersion,
      history,
      reviews,
      createdAt,
      updatedAt,
    },
  };
}

export function validateEnvelope(value: unknown): { ok: true; data: AppDataEnvelope } | { ok: false; issue: DataIssue } {
  if (!isRecord(value)) {
    return { ok: false, issue: { code: "corrupt", message: "The backup is not a data object." } };
  }
  if (value.schemaVersion !== DATA_SCHEMA_VERSION) {
    return {
      ok: false,
      issue: {
        code: "unsupported-version",
        message: "This data version is not supported by this release.",
        details: [`Expected version ${DATA_SCHEMA_VERSION}; received ${String(value.schemaVersion)}.`],
      },
    };
  }
  if (!isIsoTimestamp(value.createdAt) || !isIsoTimestamp(value.updatedAt)) {
    return { ok: false, issue: { code: "invalid-record", message: "The data timestamps are invalid." } };
  }
  const profile = normaliseProfile(value.profile);
  if (!profile || !Array.isArray(value.entries) || !Array.isArray(value.frameworks) || !isRecord(value.settings)) {
    return { ok: false, issue: { code: "invalid-record", message: "Required data sections are missing." } };
  }
  const entryResults = value.entries.map(normaliseEntry);
  const entryErrors = entryResults.flatMap((result) => result.errors);
  if (entryErrors.length) {
    return {
      ok: false,
      issue: { code: "invalid-record", message: "One or more work entries are incomplete.", details: entryErrors },
    };
  }
  const targetHours = typeof value.settings.targetHours === "number" ? value.settings.targetHours : NaN;
  if (!Number.isFinite(targetHours) || targetHours <= 0) {
    return { ok: false, issue: { code: "invalid-record", message: "The target hours value is invalid." } };
  }

  return {
    ok: true,
    data: {
      schemaVersion: DATA_SCHEMA_VERSION,
      createdAt: value.createdAt,
      updatedAt: value.updatedAt,
      profile,
      entries: entryResults.flatMap((result) => result.entry ? [result.entry] : []),
      frameworks: value.frameworks.length ? value.frameworks as AppDataEnvelope["frameworks"] : [ELECTRICAL_FRAMEWORK],
      settings: {
        targetHours,
        supervisorPreviewName: isString(value.settings.supervisorPreviewName)
          ? value.settings.supervisorPreviewName
          : "",
      },
      lastBackupAt: isIsoTimestamp(value.lastBackupAt) ? value.lastBackupAt : undefined,
    },
  };
}

function snapshotFromRaw(raw: string | null): AppDataEnvelope | null {
  if (!raw) return null;
  const parsed = readJson(raw);
  if (!parsed.ok) return null;
  const validated = validateEnvelope(parsed.value);
  return validated.ok ? validated.data : null;
}

function migrateLegacy(storage: StorageLike, now: string): DataLoadResult {
  const rawEntries = storage.getItem(LEGACY_KEYS.entries);
  const rawProfile = storage.getItem(LEGACY_KEYS.profile);
  const rawTarget = storage.getItem(LEGACY_KEYS.target);
  const supervisorName = storage.getItem(LEGACY_KEYS.supervisor) ?? "";
  if (rawEntries === null && rawProfile === null && rawTarget === null && !supervisorName) {
    return { status: "empty", data: createEmptyEnvelope(now) };
  }

  const rawBundle = JSON.stringify({
    [LEGACY_KEYS.entries]: rawEntries,
    [LEGACY_KEYS.profile]: rawProfile,
    [LEGACY_KEYS.target]: rawTarget,
    [LEGACY_KEYS.supervisor]: supervisorName,
  });
  const parsedEntries = rawEntries === null ? { ok: true as const, value: [] } : readJson(rawEntries);
  if (!parsedEntries.ok || !Array.isArray(parsedEntries.value)) {
    return {
      status: "recovery-required",
      data: null,
      raw: rawBundle,
      lastValid: snapshotFromRaw(storage.getItem(SNAPSHOT_KEY)),
      issue: { code: "corrupt", message: "Existing work entries could not be read safely." },
    };
  }
  const entryResults = parsedEntries.value.map(normaliseEntry);
  const errors = entryResults.flatMap((result) => result.errors);
  if (errors.length) {
    return {
      status: "recovery-required",
      data: null,
      raw: rawBundle,
      lastValid: snapshotFromRaw(storage.getItem(SNAPSHOT_KEY)),
      issue: { code: "invalid-record", message: "Existing work entries need recovery.", details: errors },
    };
  }
  const profileValue = rawProfile === null ? {} : readJson(rawProfile);
  if ("ok" in profileValue && !profileValue.ok) {
    return {
      status: "recovery-required",
      data: null,
      raw: rawBundle,
      lastValid: snapshotFromRaw(storage.getItem(SNAPSHOT_KEY)),
      issue: { code: "corrupt", message: "The existing apprentice profile could not be read safely." },
    };
  }
  const profile = normaliseProfile("value" in profileValue ? profileValue.value : profileValue) ?? { ...EMPTY_PROFILE };
  const target = rawTarget === null ? 800 : Number(rawTarget);
  if (!Number.isFinite(target) || target <= 0) {
    return {
      status: "recovery-required",
      data: null,
      raw: rawBundle,
      lastValid: snapshotFromRaw(storage.getItem(SNAPSHOT_KEY)),
      issue: { code: "invalid-record", message: "The existing target-hours value is invalid." },
    };
  }
  const data: AppDataEnvelope = {
    schemaVersion: DATA_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    profile,
    entries: entryResults.flatMap((result) => result.entry ? [result.entry] : []),
    frameworks: [ELECTRICAL_FRAMEWORK],
    settings: { targetHours: target, supervisorPreviewName: supervisorName },
  };
  const saved = saveData(storage, data, now);
  return saved.ok
    ? { status: "migrated", data: saved.data }
    : { status: "recovery-required", data: null, raw: rawBundle, lastValid: data, issue: saved.issue };
}

export function loadData(storage: StorageLike, now = new Date().toISOString()): DataLoadResult {
  try {
    return readStoredData(storage, now);
  } catch {
    // An unreadable store is not an empty one. Never initialize or overwrite it.
    return { status: "recovery-required", data: null, raw: "", lastValid: null,
      issue: { code: "storage-unavailable", message: "This browser is blocking access to local records. Allow site storage, then retry. Existing records have not been cleared." } };
  }
}

function readStoredData(storage: StorageLike, now: string): DataLoadResult {
  const raw = storage.getItem(DATA_KEY);
  if (raw === null) return migrateLegacy(storage, now);
  const parsed = readJson(raw);
  if (!parsed.ok) {
    return {
      status: "recovery-required",
      data: null,
      raw,
      lastValid: snapshotFromRaw(storage.getItem(SNAPSHOT_KEY)),
      issue: { code: "corrupt", message: "Saved data could not be read safely.", details: [parsed.message] },
    };
  }
  const validated = validateEnvelope(parsed.value);
  if (!validated.ok) {
    return {
      status: "recovery-required",
      data: null,
      raw,
      lastValid: snapshotFromRaw(storage.getItem(SNAPSHOT_KEY)),
      issue: validated.issue,
    };
  }
  return { status: "ready", data: validated.data };
}

export function saveData(
  storage: StorageLike,
  data: AppDataEnvelope,
  now = new Date().toISOString(),
): SaveResult {
  const next = { ...data, schemaVersion: DATA_SCHEMA_VERSION, updatedAt: now };
  const validated = validateEnvelope(next);
  if (!validated.ok) return { ok: false, data, issue: validated.issue };
  try {
    const current = storage.getItem(DATA_KEY);
    if (current && snapshotFromRaw(current)) storage.setItem(SNAPSHOT_KEY, current);
    storage.setItem(DATA_KEY, JSON.stringify(validated.data));
    return { ok: true, data: validated.data };
  } catch (error) {
    return {
      ok: false,
      data,
      issue: {
        code: "save-failed",
        message: "Changes remain in memory but could not be saved on this device.",
        details: [error instanceof Error ? error.message : "Browser storage is unavailable or full."],
      },
    };
  }
}

export function exportBackup(data: AppDataEnvelope, now = new Date().toISOString()): string {
  return JSON.stringify({ ...data, lastBackupAt: now, updatedAt: now }, null, 2);
}

function entryFingerprint(entry: WorkEntry): string {
  return [entry.workDate, entry.task.trim().toLowerCase(), entry.site.trim().toLowerCase(), entry.durationMinutes].join("|");
}

export function previewImport(raw: string, current: AppDataEnvelope): ImportPreview {
  const parsed = readJson(raw);
  if (!parsed.ok) {
    return {
      ok: false,
      raw,
      issue: { code: "corrupt", message: "The selected backup is not valid JSON.", details: [parsed.message] },
    };
  }
  const validated = validateEnvelope(parsed.value);
  if (!validated.ok) return { ok: false, raw, issue: validated.issue };
  const currentFingerprints = new Set(current.entries.map(entryFingerprint));
  const duplicateIds = validated.data.entries
    .filter((entry) => current.entries.some((existing) => existing.id === entry.id) || currentFingerprints.has(entryFingerprint(entry)))
    .map((entry) => entry.id);
  return {
    ok: true,
    data: validated.data,
    duplicateIds,
    summary: {
      entries: validated.data.entries.length,
      approved: validated.data.entries.filter((entry) => entry.status === "approved").length,
      duplicates: duplicateIds.length,
      profileName: validated.data.profile.name,
    },
  };
}

export function commitImport(
  storage: StorageLike,
  preview: Extract<ImportPreview, { ok: true }>,
  current: AppDataEnvelope,
  now = new Date().toISOString(),
): SaveResult {
  try {
    storage.setItem(SNAPSHOT_KEY, JSON.stringify(current));
  } catch (error) {
    return {
      ok: false,
      data: current,
      issue: {
        code: "save-failed",
        message: "A safety snapshot could not be created, so the import was not applied.",
        details: [error instanceof Error ? error.message : "Browser storage is unavailable or full."],
      },
    };
  }
  return saveData(storage, preview.data, now);
}

export function recoverLastValid(
  storage: StorageLike,
  now = new Date().toISOString(),
): SaveResult | null {
  const snapshot = snapshotFromRaw(storage.getItem(SNAPSHOT_KEY));
  return snapshot ? saveData(storage, snapshot, now) : null;
}

export function downloadName(prefix: string, now = new Date()): string {
  return `${prefix}-${now.toISOString().slice(0, 10)}.json`;
}
