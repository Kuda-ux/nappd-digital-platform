import { getDb } from "@/db";
import {
  thematicAreas,
  programmes,
  projects,
  posts,
  postCategories,
  events,
  resources,
  resourceCategories,
  partners,
  leadershipProfiles,
  impactStats,
  siteSettings,
  mediaAssets,
  provinces,
  districts,
  navigationItems,
} from "@/db/schema";
import { eq, and, desc, asc, gt, isNotNull, isNull, sql } from "drizzle-orm";

/**
 * Read-only repository for public website content.
 * Only published/approved records are ever returned.
 */

export async function getThematicAreas() {
  const db = getDb();
  return db
    .select()
    .from(thematicAreas)
    .where(eq(thematicAreas.isActive, true))
    .orderBy(asc(thematicAreas.sortOrder));
}

export async function getPublishedProgrammes() {
  const db = getDb();
  return db
    .select()
    .from(programmes)
    .where(eq(programmes.publicationStatus, "published"))
    .orderBy(desc(programmes.publishedAt));
}

export async function getProgrammeBySlug(slug: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(programmes)
    .where(and(eq(programmes.slug, slug), eq(programmes.publicationStatus, "published")))
    .limit(1);
  return rows[0] ?? null;
}

export async function getProjectsByProgramme(programmeId: string) {
  const db = getDb();
  return db
    .select()
    .from(projects)
    .where(and(eq(projects.programmeId, programmeId), eq(projects.publicationStatus, "published")))
    .orderBy(asc(projects.createdAt));
}

export async function getPublishedPosts(opts?: { categorySlug?: string; limit?: number; offset?: number }) {
  const db = getDb();
  const conditions = [eq(posts.status, "published"), isNotNull(posts.publishedAt)];
  let q = db
    .select({ post: posts, category: postCategories })
    .from(posts)
    .leftJoin(postCategories, eq(posts.categoryId, postCategories.id))
    .where(
      and(
        ...conditions,
        ...(opts?.categorySlug ? [eq(postCategories.slug, opts.categorySlug)] : [])
      )
    )
    .orderBy(desc(posts.publishedAt))
    .$dynamic();
  if (opts?.limit) q = q.limit(opts.limit);
  if (opts?.offset) q = q.offset(opts.offset);
  return q;
}

export async function getPostBySlug(slug: string) {
  const db = getDb();
  const rows = await db
    .select({ post: posts, category: postCategories })
    .from(posts)
    .leftJoin(postCategories, eq(posts.categoryId, postCategories.id))
    .where(and(eq(posts.slug, slug), eq(posts.status, "published")))
    .limit(1);
  return rows[0] ?? null;
}

export async function getFeaturedPost() {
  const db = getDb();
  const rows = await db
    .select({ post: posts, category: postCategories })
    .from(posts)
    .leftJoin(postCategories, eq(posts.categoryId, postCategories.id))
    .where(and(eq(posts.status, "published"), eq(posts.isFeatured, true)))
    .orderBy(desc(posts.publishedAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function getUpcomingEvents(limit = 6) {
  const db = getDb();
  return db
    .select()
    .from(events)
    .where(and(eq(events.status, "published"), gt(events.startAt, new Date())))
    .orderBy(asc(events.startAt))
    .limit(limit);
}

export async function getEventBySlug(slug: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(events)
    .where(and(eq(events.slug, slug), eq(events.status, "published")))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPastEvents(limit = 6) {
  const db = getDb();
  return db
    .select()
    .from(events)
    .where(eq(events.status, "published"))
    .orderBy(desc(events.startAt))
    .limit(limit);
}

export async function getResourceCategories() {
  const db = getDb();
  return db
    .select()
    .from(resourceCategories)
    .where(eq(resourceCategories.isActive, true))
    .orderBy(asc(resourceCategories.sortOrder), asc(resourceCategories.name));
}

export type ResourceQuery = {
  q?: string;
  categoryId?: string;
  format?: string;
  language?: string;
  year?: number;
  limit?: number;
  offset?: number;
};

export async function searchResources(opts: ResourceQuery = {}) {
  const db = getDb();
  const conditions = [
    eq(resources.status, "published"),
    // Public search only ever returns public resources
    eq(resources.accessLevel, "public"),
  ];
  if (opts.categoryId) conditions.push(eq(resources.categoryId, opts.categoryId));
  if (opts.format) conditions.push(eq(resources.format, opts.format as never));
  if (opts.language) conditions.push(eq(resources.language, opts.language));
  if (opts.year) {
    conditions.push(sql`extract(year from ${resources.publishedDate}) = ${opts.year}`);
  }
  if (opts.q) {
    // PostgreSQL full-text search via generated tsvector column (search_vector)
    conditions.push(
      sql`"resources"."search_vector" @@ plainto_tsquery('english', ${opts.q})`
    );
  }
  let q = db
    .select({ resource: resources, category: resourceCategories })
    .from(resources)
    .leftJoin(resourceCategories, eq(resources.categoryId, resourceCategories.id))
    .where(and(...conditions))
    .orderBy(desc(resources.featured), desc(resources.publishedDate))
    .$dynamic();
  if (opts.limit) q = q.limit(opts.limit);
  if (opts.offset) q = q.offset(opts.offset);
  return q;
}

export async function getResourceBySlug(slug: string) {
  const db = getDb();
  const rows = await db
    .select({ resource: resources, category: resourceCategories })
    .from(resources)
    .leftJoin(resourceCategories, eq(resources.categoryId, resourceCategories.id))
    .where(
      and(
        eq(resources.slug, slug),
        eq(resources.status, "published"),
        eq(resources.accessLevel, "public")
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function getFeaturedResources(limit = 4) {
  const db = getDb();
  return db
    .select({ resource: resources, category: resourceCategories })
    .from(resources)
    .leftJoin(resourceCategories, eq(resources.categoryId, resourceCategories.id))
    .where(
      and(
        eq(resources.status, "published"),
        eq(resources.featured, true),
        eq(resources.accessLevel, "public")
      )
    )
    .orderBy(desc(resources.publishedDate))
    .limit(limit);
}

export async function getApprovedPartners() {
  const db = getDb();
  return db
    .select()
    .from(partners)
    .where(and(eq(partners.isActive, true), eq(partners.approvalStatus, "approved")))
    .orderBy(asc(partners.sortOrder));
}

export async function getPublishedLeadership() {
  const db = getDb();
  return db
    .select()
    .from(leadershipProfiles)
    .where(and(eq(leadershipProfiles.isPublished, true), eq(leadershipProfiles.consentObtained, true)))
    .orderBy(asc(leadershipProfiles.order));
}

/** Verified impact statistics only — returns [] when none verified. */
export async function getVerifiedImpactStats() {
  const db = getDb();
  return db
    .select()
    .from(impactStats)
    .where(and(eq(impactStats.isActive, true), eq(impactStats.verified, true)))
    .orderBy(asc(impactStats.sortOrder));
}

export async function getPublicSetting(key: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(siteSettings)
    .where(and(eq(siteSettings.key, key), eq(siteSettings.isPublic, true)))
    .limit(1);
  const v = rows[0]?.value;
  return typeof v === "string" ? v : v;
}

export async function getAllPublicSettings() {
  const db = getDb();
  return db.select().from(siteSettings).where(eq(siteSettings.isPublic, true));
}

export async function getProvinces() {
  const db = getDb();
  return db.select().from(provinces).orderBy(asc(provinces.sortOrder));
}

export async function getDistrictsByProvince(provinceId: string) {
  const db = getDb();
  return db.select().from(districts).where(eq(districts.provinceId, provinceId)).orderBy(asc(districts.name));
}

export async function getMediaById(id: string) {
  const db = getDb();
  const rows = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
  return rows[0] ?? null;
}

/** Active navigation items for a given location, ordered for display. */
export async function getNavigation(location: "primary" | "footer" | "secondary") {
  const db = getDb();
  return db
    .select({
      id: navigationItems.id,
      label: navigationItems.label,
      href: navigationItems.href,
      sortOrder: navigationItems.sortOrder,
    })
    .from(navigationItems)
    .where(and(eq(navigationItems.location, location), eq(navigationItems.isActive, true), isNull(navigationItems.parentId)))
    .orderBy(asc(navigationItems.sortOrder));
}
