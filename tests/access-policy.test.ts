import { describe, expect, it } from "vitest";
import {
  FEATURE_ROUTES,
  LEARNING_ACCESS_MODE,
  getAccessDecision,
  type ProductFeature,
} from "../app/config/access-policy";

describe("open-preview access policy", () => {
  it("keeps every implemented product area available without payment", () => {
    expect(LEARNING_ACCESS_MODE).toBe("open-preview");
    for (const feature of Object.keys(FEATURE_ROUTES) as ProductFeature[]) {
      expect(getAccessDecision(feature)).toMatchObject({ allowed: true, mode: "open-preview" });
    }
  });

  it("does not treat paid or restricted modes as client-authorized", () => {
    expect(getAccessDecision("work-entries", "paid").allowed).toBe(false);
    expect(getAccessDecision("reports", "restricted").allowed).toBe(false);
  });
});
