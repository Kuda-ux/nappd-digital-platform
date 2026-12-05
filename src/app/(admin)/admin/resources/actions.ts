"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { resources } from "@/db/schema";
import { eq } from "drizzle-orm";
import { slugify } from "@/lib/utils";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const resourceSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(3).max(300),
  slug: z.string().max(300).optional(),
  description: z.string().max(10000).optional(),
  publisher: z.string().max(300).optional(),
  author: z.string().max(300).optional(),
  categoryId: z.string().uuid().optional(),
  format: z.enum(["pdf", "html", "audio", "video", "external_link", "document"]),
  externalUrl: z.string().max(1000).optional(),
  accessLevel: z.enum(["public", "members", "staff", "restricted"]),
  status: z.enum(["draft", "scheduled", "published", "archived"]),
  featured: z.boolean(),
  tags: z.string().max(2000).optional(),
  licence: z.string().max(300).optional(),
});

export async function saveResource(formData: FormData) {
  const parsed = resourceSchema.safeParse({
    id: (formData.get("id") as string) || undefined,
    title: formData.get("title"),
    slug: (formData.get("slug") as string) || undefined,
    description: (formData.get("description") as string) || undefined,
    publisher: (formData.get("publisher") as string) || undefined,
    author: (formData.get("author") as string) || undefined,
    categoryId: (formData.get("categoryId") as string) || undefined,
    format: formData.get("format"),
    externalUrl: (formData.get("externalUrl") as string) || undefined,
    accessLevel: formData.get("accessLevel"),
    status: formData.get("status"),
    featured: formData.get("featured") === "on",
    tags: (formData.get("tags") as string) || undefined,
    licence: (formData.get("licence") as string) || undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Please check the form fields." };

  const actor = await requirePermission("resources.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const d = parsed.data;
  const slug = d.slug?.trim() || slugify(d.title);
  const db = getDb();

  const tags = (d.tags ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const values = {
    title: d.title.trim(),
    slug,
    description: d.description?.trim() || null,
    publisher: d.publisher?.trim() || null,
    author: d.author?.trim() || null,
    categoryId: d.categoryId || null,
    format: d.format,
    externalUrl: d.externalUrl?.trim() || null,
    accessLevel: d.accessLevel,
    status: d.status,
    featured: d.featured,
    tags,
    licence: d.licence?.trim() || null,
    updatedAt: new Date(),
  };

  let resourceId = d.id;
  if (d.id) {
    await db.update(resources).set(values).where(eq(resources.id, d.id));
  } else {
    const [created] = await db.insert(resources).values({ ...values, createdBy: actor.id }).returning({ id: resources.id });
    resourceId = created.id;
  }

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: d.status === "published" ? "resource.published" : "content.published",
    resourceType: "resource",
    resourceId,
    metadata: { title: d.title, status: d.status },
  });

  revalidatePath("/admin/resources");
  revalidatePath("/resources");
  redirect("/admin/resources");
}

export async function deleteResource(id: string) {
  if (!z.string().uuid().safeParse(id).success) return { ok: false as const, error: "Invalid resource." };
  const actor = await requirePermission("resources.manage").catch(() => null);
  if (!actor) return { ok: false as const, error: "You do not have permission to delete resources." };
  const db = getDb();
  const deleted = await db.delete(resources).where(eq(resources.id, id)).returning({ id: resources.id });
  if (!deleted.length) return { ok: false as const, error: "Resource not found." };
  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "record.deleted",
    resourceType: "resource",
    resourceId: id,
  });
  revalidatePath("/admin/resources");
  revalidatePath("/resources");
  return { ok: true as const };
}
