import type { MetadataRoute } from "next";
import { getDb } from "@/db";
import { posts, events, programmes, projects, resources } from "@/db/schema";
import { eq, and } from "drizzle-orm";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.nappd.org";

const STATIC_ROUTES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/mission-and-objectives", priority: 0.7, changeFrequency: "monthly" },
  { path: "/programmes", priority: 0.9, changeFrequency: "weekly" },
  { path: "/events", priority: 0.9, changeFrequency: "weekly" },
  { path: "/news", priority: 0.8, changeFrequency: "weekly" },
  { path: "/resources", priority: 0.7, changeFrequency: "weekly" },
  { path: "/membership", priority: 0.8, changeFrequency: "monthly" },
  { path: "/membership/apply", priority: 0.7, changeFrequency: "yearly" },
  { path: "/donate", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "yearly" },
  { path: "/accessibility", priority: 0.3, changeFrequency: "yearly" },
  { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((r) => ({
    url: `${baseUrl}${r.path}`,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  try {
    const db = getDb();

    const [newsRows, eventRows, programmeRows, projectRows, resourceRows] = await Promise.all([
      db
        .select({ slug: posts.slug, updatedAt: posts.updatedAt, publishedAt: posts.publishedAt })
        .from(posts)
        .where(eq(posts.status, "published")),
      db
        .select({ slug: events.slug, updatedAt: events.updatedAt, publishedAt: events.publishedAt })
        .from(events)
        .where(eq(events.status, "published")),
      db
        .select({ slug: programmes.slug, updatedAt: programmes.updatedAt })
        .from(programmes)
        .where(eq(programmes.publicationStatus, "published")),
      db
        .select({ slug: projects.slug, updatedAt: projects.updatedAt })
        .from(projects)
        .where(eq(projects.publicationStatus, "published")),
      db
        .select({ slug: resources.slug, updatedAt: resources.updatedAt })
        .from(resources)
        .where(and(eq(resources.status, "published"), eq(resources.accessLevel, "public"))),
    ]);

    for (const p of newsRows) {
      entries.push({
        url: `${baseUrl}/news/${p.slug}`,
        lastModified: p.updatedAt ?? p.publishedAt ?? undefined,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
    for (const e of eventRows) {
      entries.push({
        url: `${baseUrl}/events/${e.slug}`,
        lastModified: e.updatedAt ?? e.publishedAt ?? undefined,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const p of programmeRows) {
      entries.push({
        url: `${baseUrl}/programmes/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
    for (const p of projectRows) {
      entries.push({
        url: `${baseUrl}/projects/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
    for (const r of resourceRows) {
      entries.push({
        url: `${baseUrl}/resources/${r.slug}`,
        lastModified: r.updatedAt,
        changeFrequency: "monthly",
        priority: 0.5,
      });
    }
  } catch {
    // If the DB is unreachable at build/request time, still serve static routes.
  }

  return entries;
}
