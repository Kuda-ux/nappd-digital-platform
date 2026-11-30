import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const privacyNoticeVersions = pgTable(
  "privacy_notice_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    version: text("version").notNull().unique(), // e.g. "1.0"
    title: text("title").notNull(),
    body: text("body").notNull(),
    effectiveAt: timestamp("effective_at", { withTimezone: true }).notNull(),
    isCurrent: boolean("is_current").notNull().default(false),
    createdBy: text("created_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("privacy_versions_current_idx").on(t.isCurrent)]
);

export const dataSubjectRequests = pgTable(
  "data_subject_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestType: text("request_type").notNull(), // access | correction | deletion | portability | objection
    subjectEmail: text("subject_email").notNull(),
    subjectUserId: text("subject_user_id").references(() => user.id, { onDelete: "set null" }),
    details: text("details"),
    status: text("status").notNull().default("received"), // received | in_progress | fulfilled | rejected
    handledBy: text("handled_by").references(() => user.id),
    fulfilledAt: timestamp("fulfilled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("dsr_status_idx").on(t.status), index("dsr_email_idx").on(t.subjectEmail)]
);

export const retentionPolicies = pgTable(
  "retention_policies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entityType: text("entity_type").notNull(),
    retentionDays: integer("retention_days").notNull(),
    action: text("action").notNull().default("anonymise"), // anonymise | delete | archive
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("retention_entity_idx").on(t.entityType)]
);

export const documentAccessLogs = pgTable(
  "document_access_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mediaId: uuid("media_id"),
    resourceId: uuid("resource_id"),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    accessType: text("access_type").notNull(), // view | download
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("doc_access_media_idx").on(t.mediaId),
    index("doc_access_resource_idx").on(t.resourceId),
    index("doc_access_created_idx").on(t.createdAt),
  ]
);

// Generic key/value config for settings that don't warrant dedicated columns
export const platformConfig = pgTable("platform_config", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  value: jsonb("value").notNull(),
  isSensitive: boolean("is_sensitive").notNull().default(false),
  updatedBy: text("updated_by").references(() => user.id),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
