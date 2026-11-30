import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  date,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { provinces, districts } from "./geo";
import { mediaAssets } from "./content";

export const membershipCategoryEnum = pgEnum("membership_category", [
  "member_organisation",
  "individual_member",
  "associate_member",
  "volunteer",
  "professional_associate",
  "development_partner",
]);

export const membershipCategories = pgTable(
  "membership_categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: membershipCategoryEnum("key").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    // Categories require NAPPD approval before activation
    isActive: boolean("is_active").notNull().default(false),
    requiresOrganisation: boolean("requires_organisation").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("membership_categories_active_idx").on(t.isActive)]
);

export const applicationStatusEnum = pgEnum("application_status", [
  "draft",
  "submitted",
  "under_review",
  "info_requested",
  "approved",
  "declined",
  "withdrawn",
]);

export const membershipApplications = pgTable(
  "membership_applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Public-facing reference, e.g. "NAPPD-2026-000123" — unguessable sequence + year
    reference: text("reference").notNull().unique(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => membershipCategories.id),
    status: applicationStatusEnum("status").notNull().default("draft"),
    // Applicant details — deliberately excludes diagnosis/medical history/NID
    applicantType: text("applicant_type").notNull(), // "individual" | "organisation"
    firstName: text("first_name"),
    lastName: text("last_name"),
    organisationName: text("organisation_name"),
    email: text("email").notNull(),
    phone: text("phone"),
    preferredContact: text("preferred_contact").notNull().default("email"),
    provinceId: uuid("province_id").references(() => provinces.id),
    districtId: uuid("district_id").references(() => districts.id),
    postalAddress: text("postal_address"),
    organisationType: text("organisation_type"),
    registrationNumber: text("registration_number"),
    interests: jsonb("interests").$type<string[]>().notNull().default([]),
    declarationAccepted: boolean("declaration_accepted").notNull().default(false),
    privacyNoticeVersion: text("privacy_notice_version"),
    // Review workflow
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    reviewedBy: text("reviewed_by").references(() => user.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    decisionReason: text("decision_reason"), // internal reason
    infoRequestedNote: text("info_requested_note"),
    // Linked records created on approval
    memberId: uuid("member_id"),
    organisationId: uuid("organisation_id"),
    userId: text("user_id").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("membership_applications_status_idx").on(t.status),
    index("membership_applications_email_idx").on(t.email),
    index("membership_applications_created_idx").on(t.createdAt),
  ]
);

export const memberStatusEnum = pgEnum("member_status", [
  "pending",
  "active",
  "lapsed",
  "suspended",
  "withdrawn",
]);

export const members = pgTable(
  "members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Unique, safely generated membership number, e.g. "NAPPD-M-000001"
    memberNumber: text("member_number").notNull().unique(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => membershipCategories.id),
    userId: text("user_id").references(() => user.id),
    firstName: text("first_name"),
    lastName: text("last_name"),
    email: text("email").notNull(),
    phone: text("phone"),
    provinceId: uuid("province_id").references(() => provinces.id),
    districtId: uuid("district_id").references(() => districts.id),
    status: memberStatusEnum("status").notNull().default("active"),
    joinedAt: date("joined_at"),
    membershipExpiresAt: date("membership_expires_at"),
    // Organisation link for member-organisation category
    organisationId: uuid("organisation_id"),
    applicationId: uuid("application_id").references(() => membershipApplications.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("members_status_idx").on(t.status),
    index("members_category_idx").on(t.categoryId),
    index("members_email_idx").on(t.email),
    index("members_org_idx").on(t.organisationId),
  ]
);

export const memberOrganisations = pgTable(
  "member_organisations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    shortName: text("short_name"),
    organisationType: text("organisation_type"),
    registrationNumber: text("registration_number"),
    provinceId: uuid("province_id").references(() => provinces.id),
    districtId: uuid("district_id").references(() => districts.id),
    address: text("address"),
    email: text("email"),
    phone: text("phone"),
    website: text("website"),
    description: text("description"),
    logoMediaId: uuid("logo_media_id").references(() => mediaAssets.id),
    status: memberStatusEnum("status").notNull().default("active"),
    joinedAt: date("joined_at"),
    membershipExpiresAt: date("membership_expires_at"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("member_organisations_status_idx").on(t.status),
    index("member_organisations_province_idx").on(t.provinceId),
  ]
);

export const organisationRepresentatives = pgTable(
  "organisation_representatives",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => memberOrganisations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("representative"), // chair, secretary, representative
    isPrimary: boolean("is_primary").notNull().default(false),
    authorisedAt: timestamp("authorised_at", { withTimezone: true }),
    authorisedBy: text("authorised_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("org_reps_org_user_unique").on(t.organisationId, t.userId),
    index("org_reps_user_idx").on(t.userId),
  ]
);

export const membershipStatusHistory = pgTable(
  "membership_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    memberId: uuid("member_id").references(() => members.id, { onDelete: "cascade" }),
    organisationId: uuid("organisation_id").references(() => memberOrganisations.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    reason: text("reason"),
    changedBy: text("changed_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("membership_status_member_idx").on(t.memberId),
    index("membership_status_org_idx").on(t.organisationId),
  ]
);

export const membershipDocuments = pgTable(
  "membership_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    memberId: uuid("member_id").references(() => members.id, { onDelete: "cascade" }),
    organisationId: uuid("organisation_id").references(() => memberOrganisations.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id").references(() => mediaAssets.id),
    documentType: text("document_type").notNull(), // constitution, registration_cert, etc.
    uploadedBy: text("uploaded_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("membership_documents_member_idx").on(t.memberId),
    index("membership_documents_org_idx").on(t.organisationId),
  ]
);

export const consentRecords = pgTable(
  "consent_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    subjectType: text("subject_type").notNull(), // "user" | "member" | "application" | "donor"
    subjectId: text("subject_id").notNull(),
    purpose: text("purpose").notNull(), // e.g. "membership_processing", "marketing_email"
    noticeVersion: text("notice_version").notNull(),
    granted: boolean("granted").notNull(),
    grantedAt: timestamp("granted_at", { withTimezone: true }).notNull().defaultNow(),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("consent_subject_idx").on(t.subjectType, t.subjectId),
    index("consent_user_idx").on(t.userId),
  ]
);
