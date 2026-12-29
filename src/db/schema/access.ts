import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  boolean,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * NAPPD staff/organisational roles. Deny-by-default: a user only has the
 * permissions explicitly granted through role_permissions.
 */
export const nappdRoleEnum = pgEnum("nappd_role", [
  "super_admin",
  "executive_director",
  "membership_officer",
  "programme_officer",
  "mel_officer",
  "communications_officer",
  "resource_manager",
  "event_coordinator",
  "finance_officer",
  "member_org_representative",
  "individual_member",
  "restricted_auditor",
]);

export const roles = pgTable(
  "roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: nappdRoleEnum("key").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    isSystem: boolean("is_system").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("roles_key_idx").on(t.key)]
);

export const permissions = pgTable(
  "permissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull().unique(), // e.g. "membership.review"
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("permissions_key_idx").on(t.key)]
);

export const rolePermissions = pgTable(
  "role_permissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("role_permissions_unique").on(t.roleId, t.permissionId)]
);

export const userRoles = pgTable(
  "user_roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    // Optional scoping, e.g. member organisation representative limited to one org
    scopeOrganisationId: uuid("scope_organisation_id"),
    grantedBy: text("granted_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("user_roles_unique").on(t.userId, t.roleId, t.scopeOrganisationId),
    index("user_roles_user_idx").on(t.userId),
  ]
);

export const staffInvitations = pgTable(
  "staff_invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    roleKey: nappdRoleEnum("role_key").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    invitedBy: text("invited_by")
      .notNull()
      .references(() => user.id),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("staff_invitations_email_idx").on(t.email)]
);

export const auditActionEnum = pgEnum("audit_action", [
  "auth.login",
  "auth.logout",
  "auth.login_failed",
  "user.invited",
  "user.role_changed",
  "user.disabled",
  "membership.application_submitted",
  "membership.application_reviewed",
  "membership.application_approved",
  "membership.application_declined",
  "membership.status_changed",
  "event.registration_created",
  "event.registration_cancelled",
  "event.attendance_marked",
  "resource.published",
  "resource.access_denied",
  "donation.initiated",
  "donation.confirmed",
  "donation.failed",
  "content.published",
  "content.unpublished",
  "report.exported",
  "settings.updated",
  "enquiry.assigned",
  "enquiry.resolved",
  "enquiry.updated",
  "enquiry.deleted",
  "application.updated",
  "application.deleted",
  "member.updated",
  "member.deleted",
  "organisation.updated",
  "record.created",
  "record.updated",
  "record.deleted",
]);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorUserId: text("actor_user_id").references(() => user.id),
    actorEmail: text("actor_email"), // denormalised for readability after account deletion
    action: auditActionEnum("action").notNull(),
    resourceType: text("resource_type"),
    resourceId: text("resource_id"),
    metadata: jsonb("metadata"),
    ipAddress: text("ip_address"),
    requestId: text("request_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("audit_logs_actor_idx").on(t.actorUserId),
    index("audit_logs_action_idx").on(t.action),
    index("audit_logs_resource_idx").on(t.resourceType, t.resourceId),
    index("audit_logs_created_idx").on(t.createdAt),
  ]
);

export const staffProfiles = pgTable(
  "staff_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    jobTitle: text("job_title"),
    department: text("department"),
    phone: text("phone"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("staff_profiles_user_idx").on(t.userId)]
);

