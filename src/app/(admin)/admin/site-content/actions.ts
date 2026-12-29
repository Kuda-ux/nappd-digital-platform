"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import {
  thematicAreas,
  impactStats,
  leadershipProfiles,
  partners,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";
import { slugify } from "@/lib/utils";

async function actor() {
  return requirePermission("content.edit").catch(() => null);
}

function audit(actorUser: { id: string; email: string }, action: "record.created" | "record.updated" | "record.deleted", resourceType: string, resourceId: string) {
  return logAudit({ actorUserId: actorUser.id, actorEmail: actorUser.email, action, resourceType, resourceId });
}

const boolField = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

// ---------- Thematic areas ----------
const areaSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(160),
  description: z.string().max(2000).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isActive: boolField,
});

export async function saveThematicArea(formData: FormData) {
  const a = await actor();
  if (!a) return { ok: false as const, error: "No permission." };
  const p = areaSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { ok: false as const, error: "Name is required." };
  const d = p.data;
  const db = getDb();
  const values = {
    name: d.name.trim(),
    slug: slugify(d.name),
    description: d.description?.trim() || null,
    sortOrder: d.sortOrder ?? 0,
    isActive: d.isActive,
    updatedAt: new Date(),
  };
  if (d.id) {
    await db.update(thematicAreas).set(values).where(eq(thematicAreas.id, d.id));
    await audit(a, "record.updated", "thematic_area", d.id);
  } else {
    const [row] = await db.insert(thematicAreas).values(values).returning({ id: thematicAreas.id });
    await audit(a, "record.created", "thematic_area", row.id);
  }
  revalidatePath("/admin/site-content");
  revalidatePath("/");
  return { ok: true as const };
}

export async function deleteThematicArea(id: string) {
  const a = await actor();
  if (!a) return { ok: false as const, error: "No permission." };
  const db = getDb();
  const del = await db.delete(thematicAreas).where(eq(thematicAreas.id, id)).returning({ id: thematicAreas.id });
  if (!del.length) return { ok: false as const, error: "Not found." };
  await audit(a, "record.deleted", "thematic_area", id);
  revalidatePath("/admin/site-content");
  revalidatePath("/");
  return { ok: true as const };
}

// ---------- Impact stats ----------
const statSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().min(1).max(160),
  value: z.coerce.number().int().min(0).max(999999999),
  prefix: z.string().max(20).optional(),
  suffix: z.string().max(20).optional(),
  description: z.string().max(500).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  verified: boolField,
  isActive: boolField,
});

export async function saveImpactStat(formData: FormData) {
  const a = await actor();
  if (!a) return { ok: false as const, error: "No permission." };
  const p = statSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { ok: false as const, error: "Label and a whole number value are required." };
  const d = p.data;
  const db = getDb();
  const values = {
    label: d.label.trim(),
    value: d.value,
    prefix: d.prefix?.trim() || "",
    suffix: d.suffix?.trim() || "",
    description: d.description?.trim() || null,
    sortOrder: d.sortOrder ?? 0,
    verified: d.verified,
    verifiedBy: d.verified ? a.id : null,
    verifiedAt: d.verified ? new Date() : null,
    isActive: d.isActive,
    updatedAt: new Date(),
  };
  if (d.id) {
    await db.update(impactStats).set(values).where(eq(impactStats.id, d.id));
    await audit(a, "record.updated", "impact_stat", d.id);
  } else {
    const [row] = await db.insert(impactStats).values(values).returning({ id: impactStats.id });
    await audit(a, "record.created", "impact_stat", row.id);
  }
  revalidatePath("/admin/site-content");
  revalidatePath("/");
  return { ok: true as const };
}

export async function deleteImpactStat(id: string) {
  const a = await actor();
  if (!a) return { ok: false as const, error: "No permission." };
  const db = getDb();
  const del = await db.delete(impactStats).where(eq(impactStats.id, id)).returning({ id: impactStats.id });
  if (!del.length) return { ok: false as const, error: "Not found." };
  await audit(a, "record.deleted", "impact_stat", id);
  revalidatePath("/admin/site-content");
  revalidatePath("/");
  return { ok: true as const };
}

// ---------- Leadership ----------
const leaderSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(160),
  role: z.string().min(1).max(160),
  bio: z.string().max(2000).optional(),
  order: z.coerce.number().int().min(0).max(999).optional(),
  publish: boolField,
});

export async function saveLeader(formData: FormData) {
  const a = await actor();
  if (!a) return { ok: false as const, error: "No permission." };
  const p = leaderSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { ok: false as const, error: "Name and role are required." };
  const d = p.data;
  const db = getDb();
  const values = {
    name: d.name.trim(),
    role: d.role.trim(),
    bio: d.bio?.trim() || null,
    order: d.order ?? 0,
    // Publishing implies consent has been obtained — admins must only tick this
    // for people who have agreed to be named publicly.
    isPublished: d.publish,
    consentObtained: d.publish,
    updatedAt: new Date(),
  };
  if (d.id) {
    await db.update(leadershipProfiles).set(values).where(eq(leadershipProfiles.id, d.id));
    await audit(a, "record.updated", "leadership", d.id);
  } else {
    const [row] = await db.insert(leadershipProfiles).values(values).returning({ id: leadershipProfiles.id });
    await audit(a, "record.created", "leadership", row.id);
  }
  revalidatePath("/admin/site-content");
  revalidatePath("/about");
  return { ok: true as const };
}

export async function deleteLeader(id: string) {
  const a = await actor();
  if (!a) return { ok: false as const, error: "No permission." };
  const db = getDb();
  const del = await db.delete(leadershipProfiles).where(eq(leadershipProfiles.id, id)).returning({ id: leadershipProfiles.id });
  if (!del.length) return { ok: false as const, error: "Not found." };
  await audit(a, "record.deleted", "leadership", id);
  revalidatePath("/admin/site-content");
  revalidatePath("/about");
  return { ok: true as const };
}

// ---------- Partners ----------
const partnerSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(200),
  websiteUrl: z.string().max(300).optional(),
  description: z.string().max(1000).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  approvalStatus: z.enum(["pending", "approved", "revoked"]).optional(),
  isActive: boolField,
});

export async function savePartner(formData: FormData) {
  const a = await actor();
  if (!a) return { ok: false as const, error: "No permission." };
  const p = partnerSchema.safeParse(Object.fromEntries(formData));
  if (!p.success) return { ok: false as const, error: "Partner name is required." };
  const d = p.data;
  const db = getDb();
  const values = {
    name: d.name.trim(),
    websiteUrl: d.websiteUrl?.trim() || null,
    description: d.description?.trim() || null,
    sortOrder: d.sortOrder ?? 0,
    approvalStatus: d.approvalStatus ?? "pending",
    isActive: d.isActive,
    updatedAt: new Date(),
  };
  if (d.id) {
    await db.update(partners).set(values).where(eq(partners.id, d.id));
    await audit(a, "record.updated", "partner", d.id);
  } else {
    const [row] = await db.insert(partners).values(values).returning({ id: partners.id });
    await audit(a, "record.created", "partner", row.id);
  }
  revalidatePath("/admin/site-content");
  revalidatePath("/");
  revalidatePath("/about");
  return { ok: true as const };
}

export async function deletePartner(id: string) {
  const a = await actor();
  if (!a) return { ok: false as const, error: "No permission." };
  const db = getDb();
  const del = await db.delete(partners).where(eq(partners.id, id)).returning({ id: partners.id });
  if (!del.length) return { ok: false as const, error: "Not found." };
  await audit(a, "record.deleted", "partner", id);
  revalidatePath("/admin/site-content");
  revalidatePath("/");
  revalidatePath("/about");
  return { ok: true as const };
}
