"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import { mediaAssets } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "application/pdf",
  "video/mp4",
]);

const metaSchema = z.object({
  altText: z.string().max(500).optional(),
  caption: z.string().max(1000).optional(),
  source: z.string().max(200).optional(),
  licence: z.string().max(200).optional(),
  consentStatus: z.string().max(50).optional(),
  accessLevel: z.enum(["public", "members", "staff", "restricted"]).optional(),
});

export async function uploadMedia(formData: FormData) {
  const actor = await requirePermission("media.manage").catch(() => null);
  if (!actor) return { ok: false as const, error: "You do not have permission to manage media." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false as const, error: "Please choose a file to upload." };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false as const, error: "File is too large — maximum 8 MB." };
  }
  if (!ALLOWED_MIMES.has(file.type)) {
    return { ok: false as const, error: `File type ${file.type || "unknown"} is not supported.` };
  }

  const parsed = metaSchema.safeParse({
    altText: String(formData.get("altText") ?? "") || undefined,
    caption: String(formData.get("caption") ?? "") || undefined,
    source: String(formData.get("source") ?? "") || undefined,
    licence: String(formData.get("licence") ?? "") || undefined,
    consentStatus: String(formData.get("consentStatus") ?? "") || undefined,
    accessLevel: (String(formData.get("accessLevel") ?? "") || undefined) as
      | "public"
      | "members"
      | "staff"
      | "restricted"
      | undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Please check the metadata fields." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  const db = getDb();

  await db.insert(mediaAssets).values({
    id,
    fileName: file.name || "upload",
    storageKey: `db:${id}`,
    mimeType: file.type,
    fileSize: file.size,
    data: buffer.toString("base64"),
    altText: parsed.data.altText || file.name || null,
    caption: parsed.data.caption || null,
    source: parsed.data.source || null,
    licence: parsed.data.licence || null,
    consentStatus: parsed.data.consentStatus || null,
    accessLevel: parsed.data.accessLevel ?? "public",
    uploadedBy: actor.id,
  });

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "record.created",
    resourceType: "media",
    resourceId: id,
    metadata: { fileName: file.name, mimeType: file.type, size: file.size },
  });

  revalidatePath("/admin/media");
  return { ok: true as const, id };
}

export async function updateMedia(id: string, formData: FormData) {
  const actor = await requirePermission("media.manage").catch(() => null);
  if (!actor) return { ok: false as const, error: "You do not have permission to manage media." };
  if (!z.string().uuid().safeParse(id).success) return { ok: false as const, error: "Invalid media." };

  const parsed = metaSchema.safeParse({
    altText: String(formData.get("altText") ?? "") || undefined,
    caption: String(formData.get("caption") ?? "") || undefined,
    source: String(formData.get("source") ?? "") || undefined,
    licence: String(formData.get("licence") ?? "") || undefined,
    consentStatus: String(formData.get("consentStatus") ?? "") || undefined,
    accessLevel: (String(formData.get("accessLevel") ?? "") || undefined) as
      | "public"
      | "members"
      | "staff"
      | "restricted"
      | undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Please check the fields." };

  const db = getDb();
  await db
    .update(mediaAssets)
    .set({
      altText: parsed.data.altText || null,
      caption: parsed.data.caption || null,
      source: parsed.data.source || null,
      licence: parsed.data.licence || null,
      consentStatus: parsed.data.consentStatus || null,
      accessLevel: parsed.data.accessLevel ?? "public",
    })
    .where(eq(mediaAssets.id, id));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "record.updated",
    resourceType: "media",
    resourceId: id,
  });

  revalidatePath("/admin/media");
  return { ok: true as const };
}

export async function deleteMedia(id: string) {
  const actor = await requirePermission("media.manage").catch(() => null);
  if (!actor) return { ok: false as const, error: "You do not have permission to manage media." };
  if (!z.string().uuid().safeParse(id).success) return { ok: false as const, error: "Invalid media." };

  const db = getDb();
  const deleted = await db.delete(mediaAssets).where(eq(mediaAssets.id, id)).returning({ id: mediaAssets.id });
  if (!deleted.length) return { ok: false as const, error: "Media not found." };

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "record.deleted",
    resourceType: "media",
    resourceId: id,
  });

  revalidatePath("/admin/media");
  return { ok: true as const };
}
