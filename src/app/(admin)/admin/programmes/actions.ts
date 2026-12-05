"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { programmes, thematicAreas } from "@/db/schema";
import { eq } from "drizzle-orm";
import { slugify } from "@/lib/utils";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const programmeSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(3).max(300),
  slug: z.string().max(300).optional(),
  description: z.string().max(20000).optional(),
  thematicAreaId: z.string().uuid().optional(),
  status: z.enum(["planned", "active", "completed", "suspended"]),
  publicationStatus: z.enum(["draft", "published", "archived"]),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  provinceId: z.string().uuid().optional(),
  districtId: z.string().uuid().optional(),
  objectives: z.string().max(10000).optional(),
});

export async function saveProgramme(formData: FormData) {
  const parsed = programmeSchema.safeParse({
    id: (formData.get("id") as string) || undefined,
    name: formData.get("name"),
    slug: (formData.get("slug") as string) || undefined,
    description: (formData.get("description") as string) || undefined,
    thematicAreaId: (formData.get("thematicAreaId") as string) || undefined,
    status: formData.get("status"),
    publicationStatus: formData.get("publicationStatus"),
    startDate: (formData.get("startDate") as string) || undefined,
    endDate: (formData.get("endDate") as string) || undefined,
    provinceId: (formData.get("provinceId") as string) || undefined,
    districtId: (formData.get("districtId") as string) || undefined,
    objectives: (formData.get("objectives") as string) || undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Please check the form fields." };

  const actor = await requirePermission("programmes.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const d = parsed.data;
  const slug = d.slug?.trim() || slugify(d.name);
  const db = getDb();

  // Validate thematic area if provided
  let thematicAreaId: string | null = null;
  if (d.thematicAreaId) {
    const ta = await db.select({ id: thematicAreas.id }).from(thematicAreas).where(eq(thematicAreas.id, d.thematicAreaId)).limit(1);
    thematicAreaId = ta[0]?.id ?? null;
  }

  const objectives = (d.objectives ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const values = {
    name: d.name.trim(),
    slug,
    description: d.description?.trim() || null,
    thematicAreaId,
    status: d.status,
    objectives,
    startDate: d.startDate || null,
    endDate: d.endDate || null,
    provinceId: d.provinceId || null,
    districtId: d.districtId || null,
    publicationStatus: d.publicationStatus,
    publishedAt: d.publicationStatus === "published" ? new Date() : null,
    updatedAt: new Date(),
  };

  let programmeId = d.id;
  if (d.id) {
    const existing = await db.select({ publishedAt: programmes.publishedAt }).from(programmes).where(eq(programmes.id, d.id)).limit(1);
    const keepPublishedAt = d.publicationStatus === "published" ? (existing[0]?.publishedAt ?? new Date()) : null;
    await db.update(programmes).set({ ...values, publishedAt: keepPublishedAt }).where(eq(programmes.id, d.id));
  } else {
    const [created] = await db.insert(programmes).values({ ...values, managerId: actor.id }).returning({ id: programmes.id });
    programmeId = created.id;
  }

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "content.published",
    resourceType: "programme",
    resourceId: programmeId,
    metadata: { name: d.name, status: d.status, publicationStatus: d.publicationStatus },
  });

  revalidatePath("/admin/programmes");
  revalidatePath("/programmes");
  redirect("/admin/programmes");
}

export async function deleteProgramme(id: string) {
  if (!z.string().uuid().safeParse(id).success) return { ok: false as const, error: "Invalid programme." };
  const actor = await requirePermission("programmes.manage").catch(() => null);
  if (!actor) return { ok: false as const, error: "You do not have permission to delete programmes." };
  const db = getDb();
  const deleted = await db.delete(programmes).where(eq(programmes.id, id)).returning({ id: programmes.id });
  if (!deleted.length) return { ok: false as const, error: "Programme not found." };
  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "record.deleted",
    resourceType: "programme",
    resourceId: id,
  });
  revalidatePath("/admin/programmes");
  revalidatePath("/programmes");
  return { ok: true as const };
}
