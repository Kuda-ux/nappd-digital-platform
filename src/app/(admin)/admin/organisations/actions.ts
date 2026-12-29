"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { memberOrganisations, membershipStatusHistory } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const ORG_STATUSES = ["pending", "active", "lapsed", "suspended", "withdrawn"] as const;

const detailsSchema = z.object({
  organisationId: z.string().uuid(),
  name: z.string().min(2).max(300),
  shortName: z.string().max(60).optional(),
  organisationType: z.string().max(120).optional(),
  registrationNumber: z.string().max(120).optional(),
  provinceId: z.string().uuid().optional().or(z.literal("")),
  districtId: z.string().uuid().optional().or(z.literal("")),
  address: z.string().max(500).optional(),
  email: z.string().email().max(320).optional().or(z.literal("")),
  phone: z.string().max(40).optional(),
  website: z.string().max(300).optional(),
  description: z.string().max(5000).optional(),
});

export async function updateOrganisation(formData: FormData) {
  const parsed = detailsSchema.safeParse({
    organisationId: formData.get("organisationId"),
    name: formData.get("name"),
    shortName: formData.get("shortName") || undefined,
    organisationType: formData.get("organisationType") || undefined,
    registrationNumber: formData.get("registrationNumber") || undefined,
    provinceId: formData.get("provinceId") || undefined,
    districtId: formData.get("districtId") || undefined,
    address: formData.get("address") || undefined,
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
    website: formData.get("website") || undefined,
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid organisation details." };

  const actor = await requirePermission("organisations.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const d = parsed.data;

  const rows = await db.select({ id: memberOrganisations.id }).from(memberOrganisations).where(eq(memberOrganisations.id, d.organisationId)).limit(1);
  if (!rows[0]) return { ok: false as const, error: "Organisation not found." };

  await db
    .update(memberOrganisations)
    .set({
      name: d.name.trim(),
      shortName: d.shortName?.trim() || null,
      organisationType: d.organisationType?.trim() || null,
      registrationNumber: d.registrationNumber?.trim() || null,
      provinceId: d.provinceId || null,
      districtId: d.districtId || null,
      address: d.address?.trim() || null,
      email: d.email?.trim().toLowerCase() || null,
      phone: d.phone?.trim() || null,
      website: d.website?.trim() || null,
      description: d.description?.trim() || null,
      updatedAt: new Date(),
    })
    .where(eq(memberOrganisations.id, d.organisationId));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "organisation.updated",
    resourceType: "member_organisation",
    resourceId: d.organisationId,
    metadata: { name: d.name },
  });

  revalidatePath("/admin/organisations");
  revalidatePath(`/admin/organisations/${d.organisationId}`);
  return { ok: true as const };
}

const statusSchema = z.object({
  organisationId: z.string().uuid(),
  status: z.enum(ORG_STATUSES),
  reason: z.string().max(1000).optional(),
});

export async function updateOrganisationStatus(formData: FormData) {
  const parsed = statusSchema.safeParse({
    organisationId: formData.get("organisationId"),
    status: formData.get("status"),
    reason: formData.get("reason") || undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("organisations.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const { organisationId, status, reason } = parsed.data;

  const rows = await db.select().from(memberOrganisations).where(eq(memberOrganisations.id, organisationId)).limit(1);
  const org = rows[0];
  if (!org) return { ok: false as const, error: "Organisation not found." };
  if (org.status === status) return { ok: true as const };

  // Sequential writes — neon-http driver has no transaction support
  await db.update(memberOrganisations).set({ status, updatedAt: new Date() }).where(eq(memberOrganisations.id, organisationId));
  await db.insert(membershipStatusHistory).values({
    organisationId,
    fromStatus: org.status,
    toStatus: status,
    reason: reason?.trim() || null,
    changedBy: actor.id,
  });

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "membership.status_changed",
    resourceType: "member_organisation",
    resourceId: organisationId,
    metadata: { from: org.status, to: status, name: org.name },
  });

  revalidatePath("/admin/organisations");
  revalidatePath(`/admin/organisations/${organisationId}`);
  return { ok: true as const };
}
