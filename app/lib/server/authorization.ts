import "server-only";
import { createSupabaseServerClient } from "../supabase/server";

export type OrganizationRole = "apprentice" | "supervisor" | "coordinator" | "organization_admin";
export type Permission =
  | "entry:read-own" | "entry:write-own" | "entry:submit-own" | "entry:review-assigned"
  | "assignment:manage" | "framework:manage" | "report:organization" | "membership:manage";

const permissions: Record<OrganizationRole, ReadonlySet<Permission>> = {
  apprentice: new Set(["entry:read-own", "entry:write-own", "entry:submit-own"]),
  supervisor: new Set(["entry:review-assigned"]),
  coordinator: new Set(["assignment:manage", "framework:manage", "report:organization"]),
  organization_admin: new Set(["assignment:manage", "framework:manage", "report:organization", "membership:manage"]),
};

export function roleAllows(role: OrganizationRole, permission: Permission): boolean { return permissions[role].has(permission); }

export type AuthorizedContext = { userId: string; organizationId: string; role: OrganizationRole; membershipId: string };

export async function requireOrganizationContext(organizationId: string, permission: Permission): Promise<AuthorizedContext> {
  const supabase = await createSupabaseServerClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (claimsError || typeof userId !== "string") throw new AuthorizationError("Authentication required", 401);
  const { data, error } = await supabase.from("organization_memberships").select("id, organization_id, role, status").eq("organization_id", organizationId).eq("user_id", userId).eq("status", "active").single();
  if (error || !data) throw new AuthorizationError("Access denied", 403);
  const role = data.role as OrganizationRole;
  if (!roleAllows(role, permission)) throw new AuthorizationError("Access denied", 403);
  return { userId, organizationId: data.organization_id, role, membershipId: data.id };
}

export class AuthorizationError extends Error { constructor(message: string, readonly status: 401 | 403) { super(message); } }
