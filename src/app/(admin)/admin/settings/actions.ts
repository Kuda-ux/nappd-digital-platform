"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { siteSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const schema = z.object({
  id: z.string().uuid(),
  value: z.string().max(10000),
});

export async function updateSetting(formData: FormData) {
  const parsed = schema.safeParse({
    id: formData.get("id"),
    value: formData.get("value"),
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("settings.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const rows = await db.select().from(siteSettings).where(eq(siteSettings.id, parsed.data.id)).limit(1);
  const setting = rows[0];
  if (!setting) return { ok: false as const, error: "Setting not found." };

  // Try to preserve JSON type; fall back to plain string.
  let value: unknown = parsed.data.value;
  try {
    value = JSON.parse(parsed.data.value);
  } catch {
    value = parsed.data.value;
  }

  await db
    .update(siteSettings)
    .set({ value, updatedBy: actor.id, updatedAt: new Date() })
    .where(eq(siteSettings.id, setting.id));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "settings.updated",
    resourceType: "site_setting",
    resourceId: setting.id,
    metadata: { key: setting.key },
  });

  revalidatePath("/admin/settings");
  return { ok: true as const };
}

const siteContentSchema = z.object({
  entries: z
    .string()
    .max(60000)
    .transform((s) => {
      try {
        return JSON.parse(s) as Record<string, string>;
      } catch {
        return {} as Record<string, string>;
      }
    }),
});

/** Bulk-upsert curated website content fields (homepage, contact, social…). */
export async function updateSiteContent(formData: FormData) {
  const parsed = siteContentSchema.safeParse({ entries: formData.get("entries") });
  if (!parsed.success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("settings.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const { SITE_CONTENT_KEYS } = await import("@/config/site-content");
  const allowed = new Set(SITE_CONTENT_KEYS);
  const entries = Object.entries(parsed.data.entries).filter(
    ([k, v]) => allowed.has(k) && typeof v === "string",
  );

  const db = getDb();
  for (const [key, value] of entries) {
    const trimmed = value.trim();
    const existing = await db
      .select({ id: siteSettings.id })
      .from(siteSettings)
      .where(eq(siteSettings.key, key))
      .limit(1);

    if (existing[0]) {
      await db
        .update(siteSettings)
        .set({
          value: trimmed === "" ? "" : trimmed,
          isPublic: true,
          updatedBy: actor.id,
          updatedAt: new Date(),
        })
        .where(eq(siteSettings.id, existing[0].id));
    } else {
      await db.insert(siteSettings).values({
        key,
        value: trimmed,
        isPublic: true,
        updatedBy: actor.id,
      });
    }

    await logAudit({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: "settings.updated",
      resourceType: "site_setting",
      resourceId: key,
      metadata: { key, source: "site_content_editor" },
    });
  }

  // Public pages render these values — refresh them.
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return { ok: true as const, saved: entries.length };
}
