import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(join(process.cwd(), "supabase", "migrations", "202608210006_evidence_workflow.sql"), "utf8");
const uploadRoute = readFileSync(join(process.cwd(), "app", "api", "v1", "evidence", "route.ts"), "utf8");
const downloadRoute = readFileSync(join(process.cwd(), "app", "api", "v1", "evidence", "[id]", "download", "route.ts"), "utf8");

describe("private evidence workflow contract", () => {
  it("locks the entry and binds the object path to that exact entry", () => {
    expect(workflow).toContain("where id=target_entry for update");
    expect(workflow).toContain("current.organization_id::text");
    expect(workflow).toContain("current.apprenticeship_id::text");
    expect(workflow).toContain("current.id::text");
  });

  it("uses a pending, finalize, and abort lifecycle", () => {
    expect(workflow).toContain("'pending'");
    expect(workflow).toContain("finalize_evidence_upload");
    expect(workflow).toContain("abort_evidence_upload");
    expect(workflow).toContain("scan_status<>'pending'");
  });

  it("fails safely around object upload and metadata finalization", () => {
    expect(uploadRoute).toContain("upsert:false");
    expect(uploadRoute).toContain('scanStatus:"not_scanned"');
    expect(uploadRoute).toContain('from("evidence").remove([storageKey])');
  });

  it("only produces short-lived private download links", () => {
    expect(downloadRoute).toContain("createSignedUrl(data.storage_key,60");
    expect(downloadRoute).toContain("expiresIn:60");
  });
});