import { describe, expect, it } from "vitest";
import { GET } from "../app/api/live/route";

describe("local-first liveness", () => {
  it("responds without implying optional persistence is ready", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toMatchObject({ status: "live", workspace: "local-first" });
  });
});
