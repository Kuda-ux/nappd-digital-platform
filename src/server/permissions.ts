import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getDb } from "@/db";
import { userRoles, roles, rolePermissions, permissions } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Server-side authorisation. Deny-by-default: callers must hold an explicit
 * permission granted via role_permissions. Never rely on client-side checks.
 */

export const PERMISSIONS = {
  // Membership
  "membership.read": "View membership records",
  "membership.review": "Review membership applications",
  "membership.approve": "Approve or decline applications",
  "membership.export": "Export membership data",
  // Organisations
  "organisations.manage": "Manage member organisations",
  // Programmes & MEL
  "programmes.read": "View programmes",
  "programmes.manage": "Manage programmes, projects, activities",
  "indicators.manage": "Manage MEL indicators and results",
  // Events
  "events.manage": "Manage events",
  "events.attendance": "Manage event attendance",
  // Resources & content
  "resources.manage": "Manage resource library",
  "resources.publish": "Publish resources",
  "content.edit": "Edit website content",
  "content.publish": "Publish website content",
  // Donations & finance
  "donations.read": "View donation records",
  "donations.reconcile": "Reconcile payments",
  // Reporting
  "reports.read": "View reports",
  "reports.export": "Export reports",
  // People
  "users.invite": "Invite staff",
  "users.manage": "Manage user accounts",
  "roles.manage": "Manage roles and permissions",
  // Governance
  "audit.read": "View audit logs",
  "settings.manage": "Manage organisational settings",
  "enquiries.manage": "Manage enquiries",
  "media.manage": "Manage media library",
  "notifications.send": "Send announcements and notifications",
} as const;

export type PermissionKey = keyof typeof PERMISSIONS;

export type NappdRoleKey =
  | "super_admin"
  | "executive_director"
  | "membership_officer"
  | "programme_officer"
  | "mel_officer"
  | "communications_officer"
  | "resource_manager"
  | "event_coordinator"
  | "finance_officer"
  | "member_org_representative"
  | "individual_member"
  | "restricted_auditor";

/** Default permission matrix — editable via roles admin UI. */
export const ROLE_PERMISSION_MATRIX: Record<NappdRoleKey, PermissionKey[]> = {
  super_admin: Object.keys(PERMISSIONS) as PermissionKey[],
  executive_director: [
    "membership.read", "membership.review", "membership.approve", "membership.export",
    "organisations.manage", "programmes.read", "programmes.manage", "indicators.manage",
    "events.manage", "events.attendance", "resources.manage", "resources.publish",
    "content.edit", "content.publish", "donations.read", "donations.reconcile",
    "reports.read", "reports.export", "users.invite", "users.manage",
    "enquiries.manage", "media.manage", "notifications.send",
  ],
  membership_officer: [
    "membership.read", "membership.review", "membership.approve", "membership.export",
    "organisations.manage", "reports.read", "enquiries.manage",
  ],
  programme_officer: ["programmes.read", "programmes.manage", "reports.read"],
  mel_officer: ["programmes.read", "indicators.manage", "reports.read", "reports.export"],
  communications_officer: [
    "resources.manage", "resources.publish", "content.edit", "content.publish",
    "reports.read", "enquiries.manage", "media.manage", "notifications.send",
  ],
  resource_manager: ["resources.manage", "resources.publish", "media.manage", "reports.read"],
  event_coordinator: ["events.manage", "events.attendance", "reports.read"],
  finance_officer: [
    "donations.read", "donations.reconcile", "reports.read", "reports.export", "membership.read",
  ],
  member_org_representative: [],
  individual_member: [],
  restricted_auditor: ["reports.read", "audit.read", "membership.read"],
};

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: string; // better-auth admin role: "admin" | "member"
  memberId?: string | null;
  staffProfileId?: string | null;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;
  const u = session.user as typeof session.user & {
    memberId?: string | null;
    staffProfileId?: string | null;
  };
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role ?? "member",
    memberId: u.memberId ?? null,
    staffProfileId: u.staffProfileId ?? null,
  };
}

/** Returns the set of NAPPD permission keys for a user (empty = none). */
export async function getUserPermissions(userId: string): Promise<Set<string>> {
  const db = getDb();
  const rows = await db
    .select({ key: permissions.key })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .innerJoin(rolePermissions, eq(rolePermissions.roleId, roles.id))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(userRoles.userId, userId));
  return new Set(rows.map((r) => r.key));
}

/** Fetch the user's NAPPD role keys. */
export async function getUserRoleKeys(userId: string): Promise<NappdRoleKey[]> {
  const db = getDb();
  const rows = await db
    .select({ key: roles.key })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, userId));
  return rows.map((r) => r.key as NappdRoleKey);
}

export async function hasPermission(userId: string, permission: PermissionKey): Promise<boolean> {
  const perms = await getUserPermissions(userId);
  return perms.has(permission);
}

/**
 * Guard for server actions / route handlers.
 * Throws if the user lacks the permission or is not staff.
 */
export async function requirePermission(permission: PermissionKey): Promise<SessionUser> {
  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.role !== "admin") {
    throw new Error("UNAUTHENTICATED");
  }
  const allowed = await hasPermission(sessionUser.id, permission);
  if (!allowed) {
    throw new Error("FORBIDDEN");
  }
  return sessionUser;
}

/** Member-area guard: any signed-in member or staff user. */
export async function requireMember(): Promise<SessionUser> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) throw new Error("UNAUTHENTICATED");
  return sessionUser;
}

