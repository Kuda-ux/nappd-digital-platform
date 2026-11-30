import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  boolean,
  jsonb,
  date,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { thematicAreas, mediaAssets, partners } from "./content";
import { provinces, districts } from "./geo";
import { memberOrganisations } from "./membership";

export const programmeStatusEnum = pgEnum("programme_status", [
  "planned",
  "active",
  "completed",
  "suspended",
]);

export const programmes = pgTable(
  "programmes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    thematicAreaId: uuid("thematic_area_id").references(() => thematicAreas.id),
    managerId: text("manager_id").references(() => user.id),
    status: programmeStatusEnum("status").notNull().default("planned"),
    objectives: jsonb("objectives").$type<string[]>().notNull().default([]),
    startDate: date("start_date"),
    endDate: date("end_date"),
    provinceId: uuid("province_id").references(() => provinces.id),
    districtId: uuid("district_id").references(() => districts.id),
    coverImageMediaId: uuid("cover_image_media_id").references(() => mediaAssets.id),
    // Publication for the public site
    publicationStatus: text("publication_status").notNull().default("draft"), // draft | published | archived
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("programmes_status_idx").on(t.status),
    index("programmes_thematic_idx").on(t.thematicAreaId),
    index("programmes_publication_idx").on(t.publicationStatus),
  ]
);

export const programmePartners = pgTable(
  "programme_partners",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programmeId: uuid("programme_id")
      .notNull()
      .references(() => programmes.id, { onDelete: "cascade" }),
    partnerId: uuid("partner_id")
      .notNull()
      .references(() => partners.id, { onDelete: "cascade" }),
    role: text("role"), // e.g. "funder", "implementing partner"
  },
  (t) => [uniqueIndex("programme_partners_unique").on(t.programmeId, t.partnerId)]
);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programmeId: uuid("programme_id")
      .notNull()
      .references(() => programmes.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    officerId: text("officer_id").references(() => user.id),
    status: programmeStatusEnum("status").notNull().default("planned"),
    objectives: jsonb("objectives").$type<string[]>().notNull().default([]),
    expectedOutputs: jsonb("expected_outputs").$type<string[]>().notNull().default([]),
    startDate: date("start_date"),
    endDate: date("end_date"),
    provinceId: uuid("province_id").references(() => provinces.id),
    districtId: uuid("district_id").references(() => districts.id),
    location: text("location"),
    publicationStatus: text("publication_status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("projects_programme_idx").on(t.programmeId),
    index("projects_status_idx").on(t.status),
  ]
);

export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    activityDate: date("activity_date"),
    responsibleOfficerId: text("responsible_officer_id").references(() => user.id),
    location: text("location"),
    status: text("status").notNull().default("planned"), // planned | in_progress | completed | cancelled
    plannedOutputs: jsonb("planned_outputs").$type<string[]>().notNull().default([]),
    actualOutputs: jsonb("actual_outputs").$type<string[]>().notNull().default([]),
    evidenceMediaIds: jsonb("evidence_media_ids").$type<string[]>().notNull().default([]),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("activities_project_idx").on(t.projectId),
    index("activities_date_idx").on(t.activityDate),
  ]
);

export const projectDocuments = pgTable(
  "project_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id").references(() => mediaAssets.id),
    title: text("title").notNull(),
    documentType: text("document_type"),
    uploadedBy: text("uploaded_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("project_documents_project_idx").on(t.projectId)]
);

// Organisation unit mapping for member orgs that run programmes
export const programmeOrganisations = pgTable(
  "programme_organisations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programmeId: uuid("programme_id")
      .notNull()
      .references(() => programmes.id, { onDelete: "cascade" }),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => memberOrganisations.id, { onDelete: "cascade" }),
    role: text("role"),
  },
  (t) => [uniqueIndex("programme_orgs_unique").on(t.programmeId, t.organisationId)]
);

