"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { slugify } from "@/lib/utils";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const postSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(3).max(300),
  slug: z.string().max(300).optional(),
  excerpt: z.string().max(1000).optional(),
  body: z.string().max(100000).optional(),
  categoryId: z.string().uuid().optional(),
  status: z.enum(["draft", "scheduled", "published", "archived"]),
  isFeatured: z.boolean(),
  authorName: z.string().max(200).optional(),
  seoTitle: z.string().max(300).optional(),
  seoDescription: z.string().max(500).optional(),
});

export async function savePost(formData: FormData) {
  const parsed = postSchema.safeParse({
    id: (formData.get("id") as string) || undefined,
    title: formData.get("title"),
    slug: (formData.get("slug") as string) || undefined,
    excerpt: (formData.get("excerpt") as string) || undefined,
    body: (formData.get("body") as string) || undefined,
    categoryId: (formData.get("categoryId") as string) || undefined,
    status: formData.get("status"),
    isFeatured: formData.get("isFeatured") === "on",
    authorName: (formData.get("authorName") as string) || undefined,
    seoTitle: (formData.get("seoTitle") as string) || undefined,
    seoDescription: (formData.get("seoDescription") as string) || undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Please check the form fields." };

  const actor = await requirePermission("content.edit").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const d = parsed.data;
  const slug = d.slug?.trim() || slugify(d.title);
  const db = getDb();

  const values = {
    title: d.title.trim(),
    slug,
    excerpt: d.excerpt?.trim() || null,
    body: d.body || null,
    categoryId: d.categoryId || null,
    status: d.status,
    isFeatured: d.isFeatured,
    authorName: d.authorName?.trim() || null,
    seoTitle: d.seoTitle?.trim() || null,
    seoDescription: d.seoDescription?.trim() || null,
    publishedAt: d.status === "published" ? new Date() : null,
    updatedBy: actor.id,
    updatedAt: new Date(),
  };

  let postId = d.id;
  if (d.id) {
    const existing = await db.select({ publishedAt: posts.publishedAt }).from(posts).where(eq(posts.id, d.id)).limit(1);
    const keepPublishedAt = d.status === "published" ? (existing[0]?.publishedAt ?? new Date()) : null;
    await db.update(posts).set({ ...values, publishedAt: keepPublishedAt }).where(eq(posts.id, d.id));
  } else {
    const [created] = await db.insert(posts).values({ ...values, createdBy: actor.id }).returning({ id: posts.id });
    postId = created.id;
  }

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: d.status === "published" ? "content.published" : "content.published",
    resourceType: "post",
    resourceId: postId,
    metadata: { title: d.title, status: d.status },
  });

  revalidatePath("/admin/news");
  revalidatePath("/news");
  redirect("/admin/news");
}

export async function deletePost(id: string) {
  if (!z.string().uuid().safeParse(id).success) return { ok: false as const, error: "Invalid article." };
  const actor = await requirePermission("content.edit").catch(() => null);
  if (!actor) return { ok: false as const, error: "You do not have permission to delete articles." };
  const db = getDb();
  const deleted = await db.delete(posts).where(eq(posts.id, id)).returning({ id: posts.id });
  if (!deleted.length) return { ok: false as const, error: "Article not found." };
  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "record.deleted",
    resourceType: "post",
    resourceId: id,
  });
  revalidatePath("/admin/news");
  revalidatePath("/news");
  return { ok: true as const };
}
