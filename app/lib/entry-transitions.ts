import { createId, type ReviewRecord, type WorkEntry } from "./data-model";

export type EntryEdit = Partial<
  Pick<
    WorkEntry,
    | "workDate"
    | "task"
    | "site"
    | "durationMinutes"
    | "category"
    | "classification"
    | "responsibility"
    | "methods"
    | "safety"
    | "learning"
    | "challenge"
    | "resolution"
    | "improvement"
    | "supportRequired"
    | "notes"
    | "competencyIds"
    | "evidence"
  >
>;

export function editEntry(entry: WorkEntry, patch: EntryEdit, now = new Date().toISOString()): WorkEntry {
  const nextVersion = entry.contentVersion + 1;
  const changedAfterApproval = entry.status === "approved";
  return {
    ...entry,
    ...patch,
    status: changedAfterApproval ? "submitted" : entry.status,
    contentVersion: nextVersion,
    updatedAt: now,
    history: changedAfterApproval
      ? [
          ...entry.history,
          {
            id: createId("history"),
            action: "approval-withdrawn",
            fromStatus: "approved",
            toStatus: "submitted",
            occurredAt: now,
            note: "The entry changed after approval and requires a new review.",
            contentVersion: nextVersion,
          },
        ]
      : entry.history,
  };
}

export function submitEntry(entry: WorkEntry, now = new Date().toISOString()): WorkEntry {
  if (entry.status !== "draft" && entry.status !== "returned") return entry;
  return {
    ...entry,
    status: "submitted",
    updatedAt: now,
    history: [
      ...entry.history,
      {
        id: createId("history"),
        action: "submitted",
        fromStatus: entry.status,
        toStatus: "submitted",
        occurredAt: now,
        contentVersion: entry.contentVersion,
      },
    ],
  };
}

export function approveEntry(
  entry: WorkEntry,
  reviewerName: string,
  note = "",
  now = new Date().toISOString(),
): WorkEntry {
  if (entry.status !== "submitted") return entry;
  const review: ReviewRecord = {
    id: createId("review"),
    decision: "approved",
    reviewerName: reviewerName.trim(),
    note: note.trim() || undefined,
    reviewedAt: now,
    contentVersion: entry.contentVersion,
  };
  return {
    ...entry,
    status: "approved",
    updatedAt: now,
    reviews: [...entry.reviews, review],
    history: [
      ...entry.history,
      {
        id: createId("history"),
        action: "approved",
        fromStatus: "submitted",
        toStatus: "approved",
        occurredAt: now,
        actorName: reviewerName.trim(),
        note: note.trim() || undefined,
        contentVersion: entry.contentVersion,
      },
    ],
  };
}

export function returnEntry(
  entry: WorkEntry,
  reviewerName: string,
  feedback: string,
  now = new Date().toISOString(),
): WorkEntry {
  if (entry.status !== "submitted") return entry;
  if (!feedback.trim()) throw new Error("Feedback is required when returning an entry.");
  const review: ReviewRecord = {
    id: createId("review"),
    decision: "returned",
    reviewerName: reviewerName.trim(),
    note: feedback.trim(),
    reviewedAt: now,
    contentVersion: entry.contentVersion,
  };
  return {
    ...entry,
    status: "returned",
    updatedAt: now,
    reviews: [...entry.reviews, review],
    history: [
      ...entry.history,
      {
        id: createId("history"),
        action: "returned",
        fromStatus: "submitted",
        toStatus: "returned",
        occurredAt: now,
        actorName: reviewerName.trim(),
        note: feedback.trim(),
        contentVersion: entry.contentVersion,
      },
    ],
  };
}

export function confirmsEntryDeletion(input: string, entry: WorkEntry): boolean {
  return input.trim().toUpperCase() === entry.reference.toUpperCase();
}
