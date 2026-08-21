export type LearningAccessMode = "open-preview" | "paid" | "restricted";

export const LEARNING_ACCESS_MODE = "open-preview" satisfies LearningAccessMode;

export type ProductFeature =
  | "overview"
  | "profile"
  | "work-entries"
  | "competencies"
  | "reviews"
  | "reports"
  | "exports"
  | "settings";

export type AccessDecision = {
  allowed: boolean;
  mode: LearningAccessMode;
  reason: string;
};

const OPEN_PREVIEW_FEATURES: ReadonlySet<ProductFeature> = new Set([
  "overview",
  "profile",
  "work-entries",
  "competencies",
  "reviews",
  "reports",
  "exports",
  "settings",
]);

export const FEATURE_ROUTES: Readonly<Record<ProductFeature, string>> = {
  overview: "/dashboard",
  profile: "/profile",
  "work-entries": "/entries",
  competencies: "/competencies",
  reviews: "/reviews",
  reports: "/reports",
  exports: "/reports",
  settings: "/settings",
};

export function getAccessDecision(
  feature: ProductFeature,
  mode: LearningAccessMode = LEARNING_ACCESS_MODE,
): AccessDecision {
  if (mode === "open-preview" && OPEN_PREVIEW_FEATURES.has(feature)) {
    return {
      allowed: true,
      mode,
      reason: "Available during the open preview. No payment is required.",
    };
  }

  return {
    allowed: false,
    mode,
    reason:
      mode === "paid"
        ? "Paid access requires a server-verified entitlement."
        : "Access is restricted by the current server policy.",
  };
}

export function isFeatureAvailable(feature: ProductFeature): boolean {
  return getAccessDecision(feature).allowed;
}

export const OPEN_PREVIEW_NOTICE =
  "Open preview ? No payment required ? Access rules may change in a future release.";

// Future paid or restricted modes must resolve authorization on the server.
// Query parameters, localStorage values, and other client-editable state are
// intentionally not accepted as entitlement sources.
