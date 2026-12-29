"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { navigationItems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const navSchema = z.object({
  label: z.string().min(1).max(80),
  href: z.string().min(1).max(300),
  location: z.enum(["primary", "footer", "secondary"]),
  parentId: z.string().uuid().nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isActive: z.coerce.boolean().optional(),
});

export async function saveNavItem(formData: FormData) {
  const actor = await requirePermission("settings.manage").catch(() => null);
  if (!actor) return { ok: false as const, error: "You do not have permission to manage navigation." };

  const parsed = navSchema.safeParse({
    label: formData.get("label"),
    href: formData.get("href"),
    location: formData.get("location"),
    parentId: formData.get("parentId") || null,
    sortOrder: formData.get("sortOrder") || 0,
    isActive: formData.get("isActive") === "on" || formData.get("isActive") === "true",
  });
  if (!parsed.success) return { ok: false as const, error: "Please check the fields (label and link are required)." };

  const d = parsed.data;
  const id = String(formData.get("id") ?? "");
  const db = getDb();

  if (id && z.string().uuid().safeParse(id).success) {
    await db
      .update(navigationItems)
      .set({
        label: d.label.trim(),
        href: d.href.trim(),
        location: d.location,
        parentId: d.parentId ?? null,
        sortOrder: d.sortOrder ?? 0,
        isActive: d.isActive ?? true,
      })
      .where(eq(navigationItems.id, id));
    await logAudit({ actorUserId: actor.id, actorEmail: actor.email, action: "record.updated", resourceType: "navigation", resourceId: id });
  } else {
    const [row] = await db
      .insert(navigationItems)
      .values({
        label: d.label.trim(),
        href: d.href.trim(),
        location: d.location,
        parentId: d.parentId ?? null,
        sortOrder: d.sortOrder ?? 0,
        isActive: d.isActive ?? true,
      })
      .returning({ id: navigationItems.id });
    await logAudit({ actorUserId: actor.id, actorEmail: actor.email, action: "record.created", resourceType: "navigation", resourceId: row.id });
  }

  revalidatePath("/admin/navigation");
  revalidatePath("/");
  return { ok: true as const };
}

export async function deleteNavItem(id: string) {
  const actor = await requirePermission("settings.manage").catch(() => null);
  if (!actor) return { ok: false as const, error: "You do not have permission to manage navigation." };
  if (!z.string().uuid().safeParse(id).success) return { ok: false as const, error: "Invalid item." };

  const db = getDb();
  const deleted = await db.delete(navigationItems).where(eq(navigationItems.id, id)).returning({ id: navigationItems.id });
  if (!deleted.length) return { ok: false as const, error: "Item not found." };

  await logAudit({ actorUserId: actor.id, actorEmail: actor.email, action: "record.deleted", resourceType: "navigation", resourceId: id });
  revalidatePath("/admin/navigation");
  revalidatePath("/");
  return { ok: true as const };
}
