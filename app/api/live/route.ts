import { privateJson } from "../../lib/server/request-security";

/** Process liveness only. /api/health remains the separate, fail-closed
 * readiness check for optional server persistence. */
export async function GET() {
  return privateJson({ status: "live", workspace: "local-first", timestamp: new Date().toISOString() });
}
