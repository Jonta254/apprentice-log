import { z } from "zod";

export const uuidSchema = z.string().uuid();
export const paginationSchema = z.object({ cursor: z.string().max(200).optional(), limit: z.coerce.number().int().min(1).max(100).default(25) });
export const evidenceMetadataSchema = z.object({
  entryId: uuidSchema,
  entryRevision: z.number().int().positive(),
  filename: z.string().min(1).max(180),
  size: z.number().int().positive().max(10 * 1024 * 1024),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i),
});

export function normalizeFilename(filename: string): string {
  const basename = filename.replaceAll("\\", "/").split("/").pop() ?? "evidence";
  return basename.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/\.{2,}/g, ".").slice(0, 120) || "evidence";
}

export function validateMutationOrigin(request: Request, appOrigin: string): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(appOrigin).origin; } catch { return false; }
}

export function privateJson(body: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { ...init, headers });
}
