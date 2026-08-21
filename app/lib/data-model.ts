export const DATA_SCHEMA_VERSION = 1 as const;

export type EntryStatus = "draft" | "submitted" | "returned" | "approved";
export type EvidenceType = "photo" | "document" | "drawing" | "link" | "other";
export type HistoryAction =
  | "created"
  | "submitted"
  | "returned"
  | "approved"
  | "approval-withdrawn"
  | "restored";

export type StatusHistoryEvent = {
  id: string;
  action: HistoryAction;
  fromStatus?: EntryStatus;
  toStatus: EntryStatus;
  occurredAt: string;
  actorName?: string;
  note?: string;
  contentVersion: number;
};

export type ReviewRecord = {
  id: string;
  decision: "approved" | "returned" | "revoked";
  reviewerName: string;
  note?: string;
  reviewedAt: string;
  contentVersion: number;
};

export type EvidenceReference = {
  id: string;
  type: EvidenceType;
  title: string;
  description?: string;
  reference?: string;
  evidenceDate: string;
  createdAt: string;
  localOnly: true;
};

export type WorkEntry = {
  id: string;
  reference: string;
  workDate: string;
  task: string;
  site: string;
  durationMinutes: number;
  category: string;
  classification: "on-the-job" | "off-the-job" | "custom";
  responsibility: string;
  methods: string;
  safety: string;
  learning: string;
  challenge: string;
  resolution: string;
  improvement: string;
  supportRequired: boolean;
  notes: string;
  competencyIds: string[];
  evidence: EvidenceReference[];
  status: EntryStatus;
  contentVersion: number;
  history: StatusHistoryEvent[];
  reviews: ReviewRecord[];
  createdAt: string;
  updatedAt: string;
};

export type ApprenticeProfile = {
  name: string;
  trade: string;
  employer: string;
  provider: string;
  qualification: string;
  startDate: string;
  apprenticeReference: string;
};

export type Competency = {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  active: boolean;
  guidanceHours?: number;
};

export type CompetencyFramework = {
  id: string;
  name: string;
  version: string;
  trade: string;
  description: string;
  active: boolean;
  competencies: Competency[];
};

export type AppSettings = {
  targetHours: number;
  supervisorPreviewName: string;
};

export type AppDataEnvelope = {
  schemaVersion: typeof DATA_SCHEMA_VERSION;
  createdAt: string;
  updatedAt: string;
  profile: ApprenticeProfile;
  entries: WorkEntry[];
  frameworks: CompetencyFramework[];
  settings: AppSettings;
  lastBackupAt?: string;
};

export const EMPTY_PROFILE: ApprenticeProfile = {
  name: "",
  trade: "",
  employer: "",
  provider: "",
  qualification: "",
  startDate: "",
  apprenticeReference: "",
};

export const ELECTRICAL_FRAMEWORK: CompetencyFramework = {
  id: "framework-electrical-preview-v1",
  name: "Electrical apprenticeship preview framework",
  version: "1.0",
  trade: "Electrical",
  description:
    "Configurable starter framework retained from the original preview. Confirm requirements with the relevant employer and training provider.",
  active: true,
  competencies: [
    ["EL-INSTALL", "Electrical Installation", 200],
    ["EL-DIST", "Switchboard & Distribution", 150],
    ["EL-CABLE", "Cable Management", 120],
    ["EL-TEST", "Testing & Commissioning", 100],
    ["EL-FAULT", "Fault Finding", 80],
    ["EL-MOTOR", "Motor Circuits", 80],
    ["EL-LIGHT", "Lighting Systems", 40],
    ["EL-SAFE", "Safety & Compliance", 30],
  ].map(([code, title, guidanceHours], index) => ({
    id: `competency-${String(code).toLowerCase()}`,
    code: String(code),
    title: String(title),
    description: `${String(title)} activities and supporting evidence.`,
    category: index === 7 ? "Safety" : "Technical practice",
    active: true,
    guidanceHours: Number(guidanceHours),
  })),
};

export function createEmptyEnvelope(now = new Date().toISOString()): AppDataEnvelope {
  return {
    schemaVersion: DATA_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    profile: { ...EMPTY_PROFILE },
    entries: [],
    frameworks: [ELECTRICAL_FRAMEWORK],
    settings: { targetHours: 800, supervisorPreviewName: "" },
  };
}

export function createId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}

export function entryReference(id: string): string {
  return `AL-${id.replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase()}`;
}
