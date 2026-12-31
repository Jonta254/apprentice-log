import { describe, expect, it } from "vitest";
import { createEmptyEnvelope, type AppDataEnvelope, type WorkEntry } from "../app/lib/data-model";
import {
  DATA_KEY,
  LEGACY_KEYS,
  SNAPSHOT_KEY,
  commitImport,
  exportBackup,
  loadData,
  previewImport,
  recoverLastValid,
  saveData,
  validateEnvelope,
  type StorageLike,
} from "../app/lib/data-store";
import { approveEntry, confirmsEntryDeletion, editEntry } from "../app/lib/entry-transitions";

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  failWrites = false;

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    if (this.failWrites) throw new DOMException("Storage quota exceeded", "QuotaExceededError");
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

const NOW = "2026-08-21T10:00:00.000Z";
const LATER = "2026-08-21T11:00:00.000Z";

function legacyEntry(overrides: Record<string, unknown> = {}) {
  return {
    id: "legacy-1",
    date: "2026-08-20",
    task: "Terminate a distribution board",
    category: "Switchboard & Distribution",
    site: "Training workshop",
    hours: 4,
    notes: "Checked against the drawing",
    status: "pending",
    createdAt: NOW,
    ...overrides,
  };
}

function migratedData(): { storage: MemoryStorage; data: AppDataEnvelope } {
  const storage = new MemoryStorage();
  storage.setItem(LEGACY_KEYS.entries, JSON.stringify([legacyEntry()]));
  storage.setItem(LEGACY_KEYS.profile, JSON.stringify({ name: "Amina", trade: "Electrical", unknown: true }));
  storage.setItem(LEGACY_KEYS.target, "900");
  storage.setItem(LEGACY_KEYS.supervisor, "Local supervisor");
  const result = loadData(storage, NOW);
  if (!result.data) throw new Error("Expected migrated data");
  return { storage, data: result.data };
}

describe("local data migration and recovery", () => {
  it("does not interpret denied reads as an empty workspace or write replacement data", () => {
    const storage = new MemoryStorage();
    storage.setItem(DATA_KEY, "existing record");
    const denied: StorageLike = {
      getItem: () => { throw new DOMException("Storage blocked", "SecurityError"); },
      setItem: () => { throw new Error("Unexpected write"); },
      removeItem: () => { throw new Error("Unexpected removal"); },
    };
    const result = loadData(denied, NOW);
    expect(result).toMatchObject({ status: "recovery-required", data: null, raw: "", lastValid: null, issue: { code: "storage-unavailable" } });
    expect(storage.getItem(DATA_KEY)).toBe("existing record");
  });
  it("migrates every legacy key without deleting the originals", () => {
    const { storage, data } = migratedData();
    expect(data.entries).toHaveLength(1);
    expect(data.entries[0]).toMatchObject({ status: "submitted", durationMinutes: 240 });
    expect(data.profile.name).toBe("Amina");
    expect(data.settings).toEqual({ targetHours: 900, supervisorPreviewName: "Local supervisor" });
    expect(storage.getItem(LEGACY_KEYS.entries)).not.toBeNull();
    expect(storage.getItem(DATA_KEY)).not.toBeNull();
  });

  it("preserves malformed legacy JSON and requires recovery", () => {
    const storage = new MemoryStorage();
    storage.setItem(LEGACY_KEYS.entries, "{not json");
    const result = loadData(storage, NOW);
    expect(result.status).toBe("recovery-required");
    if (result.status === "recovery-required") expect(result.raw).toContain("{not json");
    expect(storage.getItem(LEGACY_KEYS.entries)).toBe("{not json");
  });

  it("rejects incomplete records instead of dropping them", () => {
    const storage = new MemoryStorage();
    storage.setItem(LEGACY_KEYS.entries, JSON.stringify([legacyEntry({ task: "" })]));
    const result = loadData(storage, NOW);
    expect(result.status).toBe("recovery-required");
    if (result.status === "recovery-required") {
      expect(result.issue.details?.join(" ")).toContain("task description");
    }
  });

  it("accepts unknown fields while retaining the supported schema", () => {
    const data = { ...createEmptyEnvelope(NOW), unknownFutureField: { safe: true } };
    const result = validateEnvelope(data);
    expect(result.ok).toBe(true);
    if (result.ok) expect("unknownFutureField" in result.data).toBe(false);
  });

  it("rejects unsupported schema versions", () => {
    const result = validateEnvelope({ ...createEmptyEnvelope(NOW), schemaVersion: 99 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issue.code).toBe("unsupported-version");
  });

  it("keeps in-memory data when browser storage quota fails", () => {
    const storage = new MemoryStorage();
    const data = createEmptyEnvelope(NOW);
    storage.failWrites = true;
    const result = saveData(storage, data, LATER);
    expect(result.ok).toBe(false);
    expect(result.data).toEqual(data);
    if (!result.ok) expect(result.issue.code).toBe("save-failed");
  });

  it("creates a restorable snapshot before replacement import", () => {
    const { storage, data } = migratedData();
    const replacement = { ...createEmptyEnvelope(LATER), profile: { ...data.profile, name: "Replacement" } };
    const preview = previewImport(exportBackup(replacement, LATER), data);
    expect(preview.ok).toBe(true);
    if (!preview.ok) return;
    const committed = commitImport(storage, preview, data, LATER);
    expect(committed.ok).toBe(true);
    expect(storage.getItem(SNAPSHOT_KEY)).not.toBeNull();
    const restored = recoverLastValid(storage, "2026-08-21T12:00:00.000Z");
    expect(restored?.data.profile.name).toBe("Amina");
  });

  it("detects duplicate entries before import", () => {
    const { data } = migratedData();
    const preview = previewImport(exportBackup(data, LATER), data);
    expect(preview.ok).toBe(true);
    if (preview.ok) expect(preview.summary.duplicates).toBe(1);
  });
});

describe("approval integrity and deletion confirmation", () => {
  function submittedEntry(): WorkEntry {
    const { data } = migratedData();
    return data.entries[0];
  }

  it("preserves approval history when an approved entry changes", () => {
    const approved = approveEntry(submittedEntry(), "Sam Supervisor", "Observed safely", LATER);
    const edited = editEntry(approved, { task: "Corrected task detail" }, "2026-08-21T12:00:00.000Z");
    expect(edited.status).toBe("submitted");
    expect(edited.reviews).toHaveLength(1);
    expect(edited.history.map((event) => event.action)).toContain("approval-withdrawn");
    expect(edited.contentVersion).toBe(2);
  });

  it("does not approve the same content twice", () => {
    const approved = approveEntry(submittedEntry(), "Sam", "", LATER);
    const second = approveEntry(approved, "Sam", "", "2026-08-21T12:00:00.000Z");
    expect(second).toBe(approved);
    expect(second.reviews).toHaveLength(1);
  });

  it("requires the stable reference before destructive deletion", () => {
    const entry = submittedEntry();
    expect(confirmsEntryDeletion("delete", entry)).toBe(false);
    expect(confirmsEntryDeletion(entry.reference.toLowerCase(), entry)).toBe(true);
  });
});
