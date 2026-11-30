import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { user } from "./auth";
import { mediaAssets, publicationStatusEnum } from "./content";

export const resourceFormatEnum = pgEnum("resource_format", [
  "pdf",
  "html",
  "audio",
  "video",
  "external_link",
  "document",
]);

export const resourceAccessEnum = pgEnum("resource_access", [
  "public",
  "members",
  "staff",
  "restricted",
]);

export const resourceCategories = pgTable(
  "resource_categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    parentId: uuid("parent_id"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("resource_categories_active_idx").on(t.isActive)]
);

export const resources = pgTable(
  "resources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    publisher: text("publisher"),
    author: text("author"),
    publishedDate: timestamp("published_date", { withTimezone: true }),
    language: text("language").notNull().default("en"),
    categoryId: uuid("category_id").references(() => resourceCategories.id),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    format: resourceFormatEnum("format").notNull().default("document"),
    mediaId: uuid("media_id").references(() => mediaAssets.id),
    externalUrl: text("external_url"),
    fileSize: integer("file_size"),
    fileFormat: text("file_format"),
    licence: text("licence"),
    accessibilityInfo: text("accessibility_info"),
    accessLevel: resourceAccessEnum("access_level").notNull().default("public"),
    status: publicationStatusEnum("status").notNull().default("draft"),
    featured: boolean("featured").notNull().default(false),
    downloadCount: integer("download_count").notNull().default(0),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    createdBy: text("created_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    // Full-text search uses a generated tsvector column added by a custom
    // migration (see src/db/migrations). Not declared in Drizzle schema.
  },
  (t) => [
    index("resources_status_idx").on(t.status),
    index("resources_category_idx").on(t.categoryId),
    index("resources_access_idx").on(t.accessLevel),
    index("resources_featured_idx").on(t.featured),
  ]
);

export const resourceDownloadEvents = pgTable(
  "resource_download_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id),
    // Aggregate analytics only — no reading-behaviour tracking
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("resource_downloads_resource_idx").on(t.resourceId)]
);

export const resourceTagRelations = pgTable(
  "resource_tag_relations",
  {
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    tag: text("tag").notNull(),
  },
  (t) => [uniqueIndex("resource_tag_unique").on(t.resourceId, t.tag)]
);
