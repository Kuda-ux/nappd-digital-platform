import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const contentStatusEnum = pgEnum("content_status", [
  "draft",
  "in_review",
  "published",
  "archived",
]);

export const publicationStatusEnum = pgEnum("publication_status", [
  "draft",
  "scheduled",
  "published",
  "archived",
]);

// ---------- Media ----------
export const mediaAccessEnum = pgEnum("media_access", ["public", "members", "staff", "restricted"]);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fileName: text("file_name").notNull(),
    storageKey: text("storage_key").notNull().unique(),
    mimeType: text("mime_type").notNull(),
    fileSize: integer("file_size").notNull(),
    // Base64-encoded file contents for self-contained storage.
    // Files are served via /api/media/[id]. Null for externally hosted assets.
    data: text("data"),
    width: integer("width"),
    height: integer("height"),
    altText: text("alt_text"),
    caption: text("caption"),
    source: text("source"), // e.g. "NAPPD archive", "licensed stock"
    licence: text("licence"),
    consentStatus: text("consent_status"), // e.g. "obtained", "not_required", "pending"
    accessLevel: mediaAccessEnum("access_level").notNull().default("public"),
    uploadedBy: text("uploaded_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_assets_mime_idx").on(t.mimeType), index("media_assets_access_idx").on(t.accessLevel)]
);

// ---------- Thematic areas (focus areas — editable, not approved programme names) ----------
export const thematicAreas = pgTable(
  "thematic_areas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    imageMediaId: uuid("image_media_id").references(() => mediaAssets.id),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("thematic_areas_active_idx").on(t.isActive)]
);

// ---------- Pages & sections (CMS) ----------
export const pages = pgTable(
  "pages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    status: contentStatusEnum("status").notNull().default("draft"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    ogImageMediaId: uuid("og_image_media_id").references(() => mediaAssets.id),
    // Structured section content for flexible editorial pages
    sections: jsonb("sections").$type<PageSection[]>().notNull().default([]),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => user.id),
    updatedBy: text("updated_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("pages_status_idx").on(t.status)]
);

export type PageSection = {
  type:
    | "rich_text"
    | "image"
    | "quote"
    | "stat"
    | "cta"
    | "timeline"
    | "values_grid"
    | "objectives_list"
    | "contact_details";
  heading?: string;
  body?: string; // sanitized HTML/markdown
  mediaId?: string;
  items?: { label: string; value?: string; description?: string }[];
};

export const contentRevisions = pgTable(
  "content_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entityType: text("entity_type").notNull(), // "page" | "post" | "programme" | ...
    entityId: uuid("entity_id").notNull(),
    version: integer("version").notNull(),
    snapshot: jsonb("snapshot").notNull(),
    editedBy: text("edited_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("content_revisions_entity_idx").on(t.entityType, t.entityId)]
);

// ---------- News / posts ----------
export const postCategories = pgTable(
  "post_categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => []
);

export const postTags = pgTable(
  "post_tags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    slug: text("slug").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => []
);

export const postTagRelations = pgTable(
  "post_tag_relations",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => postTags.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("post_tag_unique").on(t.postId, t.tagId)]
);

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    excerpt: text("excerpt"),
    // Sanitised rich text (HTML subset)
    body: text("body"),
    categoryId: uuid("category_id").references(() => postCategories.id),
    featuredImageMediaId: uuid("featured_image_media_id").references(() => mediaAssets.id),
    status: publicationStatusEnum("status").notNull().default("draft"),
    isFeatured: boolean("is_featured").notNull().default(false),
    authorName: text("author_name"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    createdBy: text("created_by").references(() => user.id),
    updatedBy: text("updated_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("posts_status_idx").on(t.status),
    index("posts_published_idx").on(t.publishedAt),
    index("posts_category_idx").on(t.categoryId),
  ]
);

// ---------- Partners ----------
export const partners = pgTable(
  "partners",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    logoMediaId: uuid("logo_media_id").references(() => mediaAssets.id),
    websiteUrl: text("website_url"),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    // Only display partners with verified approval
    approvalStatus: text("approval_status").notNull().default("pending"), // pending | approved | revoked
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("partners_active_idx").on(t.isActive, t.approvalStatus)]
);

// ---------- Leadership ----------
export const leadershipProfiles = pgTable(
  "leadership_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    role: text("role").notNull(), // e.g. "Chairperson", "Executive Director"
    bio: text("bio"),
    photoMediaId: uuid("photo_media_id").references(() => mediaAssets.id),
    order: integer("order").notNull().default(0),
    // Only publish after approval and consent
    isPublished: boolean("is_published").notNull().default(false),
    consentObtained: boolean("consent_obtained").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("leadership_published_idx").on(t.isPublished)]
);

// ---------- Navigation ----------
export const navigationItems = pgTable(
  "navigation_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    label: text("label").notNull(),
    href: text("href").notNull(),
    location: text("location").notNull().default("primary"), // primary | footer | secondary
    parentId: uuid("parent_id"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("navigation_location_idx").on(t.location, t.isActive)]
);

// ---------- Site settings ----------
export const siteSettings = pgTable("site_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull().unique(),
  value: jsonb("value").notNull(),
  isPublic: boolean("is_public").notNull().default(true),
  updatedBy: text("updated_by").references(() => user.id),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Impact statistics (verified only) ----------
export const impactStats = pgTable("impact_stats", {
  id: uuid("id").primaryKey().defaultRandom(),
  label: text("label").notNull(),
  value: integer("value").notNull(),
  prefix: text("prefix").notNull().default(""),
  suffix: text("suffix").notNull().default(""),
  description: text("description"),
  // Statistics must be verified and approved before display
  verified: boolean("verified").notNull().default(false),
  verifiedBy: text("verified_by").references(() => user.id),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  source: text("source"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

