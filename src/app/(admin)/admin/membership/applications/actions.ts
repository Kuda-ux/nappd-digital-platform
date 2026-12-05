"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { membershipApplications, members } from "@/db/schema";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";
import { reviewApplication, type ReviewAction } from "@/server/services/membership";

const actionSchema = z.object({
  applicationId: z.string().uuid(),
  action: z.enum(["approve", "decline", "request_info", "start_review"]),
  reason: z.string().max(2000).optional(),
  infoNote: z.string().max(2000).optional(),
});

export async function reviewMembershipApplication(formData: FormData) {
  const parsed = actionSchema.safeParse({
    applicationId: formData.get("applicationId"),
    action: formData.get("action"),
    reason: formData.get("reason") ?? undefined,
    infoNote: formData.get("infoNote") ?? undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("membership.approve").catch((e) => {
    if (e.message === "UNAUTHENTICATED") throw new Error("UNAUTHENTICATED");
    throw new Error("FORBIDDEN");
  });

  try {
    const result = await reviewApplication({
      applicationId: parsed.data.applicationId,
      action: parsed.data.action as ReviewAction,
      actorUserId: actor.id,
      actorEmail: actor.email,
      reason: parsed.data.reason,
      infoNote: parsed.data.infoNote,
    });
    revalidatePath("/admin/membership/applications");
    revalidatePath(`/admin/membership/applications/${parsed.data.applicationId}`);
    return { ok: true as const, ...result };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : "Action failed." };
  }
}

const editSchema = z.object({
  applicationId: z.string().uuid(),
  applicantType: z.enum(["individual", "organisation"]),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  organisationName: z.string().max(300).optional(),
  email: z.string().email().max(320),
  phone: z.string().max(40).optional(),
  preferredContact: z.string().max(40).optional(),
  provinceId: z.string().uuid().optional().or(z.literal("")),
  districtId: z.string().uuid().optional().or(z.literal("")),
  postalAddress: z.string().max(500).optional(),
  organisationType: z.string().max(120).optional(),
  registrationNumber: z.string().max(120).optional(),
  interests: z.string().max(1000).optional(),
});

/** Staff corrections to applicant details. Blocked once a decision creates records. */
export async function updateApplication(formData: FormData) {
  const parsed = editSchema.safeParse({
    applicationId: formData.get("applicationId"),
    applicantType: formData.get("applicantType"),
    firstName: formData.get("firstName") || undefined,
    lastName: formData.get("lastName") || undefined,
    organisationName: formData.get("organisationName") || undefined,
    email: formData.get("email"),
    phone: formData.get("phone") || undefined,
    preferredContact: formData.get("preferredContact") || undefined,
    provinceId: formData.get("provinceId") || undefined,
    districtId: formData.get("districtId") || undefined,
    postalAddress: formData.get("postalAddress") || undefined,
    organisationType: formData.get("organisationType") || undefined,
    registrationNumber: formData.get("registrationNumber") || undefined,
    interests: formData.get("interests") || undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid application details." };

  const actor = await requirePermission("membership.review").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const d = parsed.data;

  const rows = await db.select().from(membershipApplications).where(eq(membershipApplications.id, d.applicationId)).limit(1);
  const app = rows[0];
  if (!app) return { ok: false as const, error: "Application not found." };
  if (["approved", "declined"].includes(app.status)) {
    return { ok: false as const, error: `Cannot edit an application that is ${app.status}. Manage the member record instead.` };
  }

  const interests = (d.interests ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20);

  await db
    .update(membershipApplications)
    .set({
      applicantType: d.applicantType,
      firstName: d.applicantType === "individual" ? d.firstName?.trim() || null : null,
      lastName: d.applicantType === "individual" ? d.lastName?.trim() || null : null,
      organisationName: d.applicantType === "organisation" ? d.organisationName?.trim() || null : null,
      email: d.email.trim().toLowerCase(),
      phone: d.phone?.trim() || null,
      preferredContact: d.preferredContact || app.preferredContact,
      provinceId: d.provinceId || null,
      districtId: d.districtId || null,
      postalAddress: d.postalAddress?.trim() || null,
      organisationType: d.organisationType?.trim() || null,
      registrationNumber: d.registrationNumber?.trim() || null,
      interests,
      updatedAt: new Date(),
    })
    .where(eq(membershipApplications.id, d.applicationId));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "application.updated",
    resourceType: "membership_application",
    resourceId: d.applicationId,
    metadata: { reference: app.reference },
  });

  revalidatePath(`/admin/membership/applications/${d.applicationId}`);
  revalidatePath("/admin/membership/applications");
  return { ok: true as const };
}

/** Delete a non-approved application. Approved applications are linked to member records. */
export async function deleteApplication(formData: FormData) {
  const applicationId = String(formData.get("applicationId") ?? "");
  if (!z.string().uuid().safeParse(applicationId).success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("membership.review").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const rows = await db.select().from(membershipApplications).where(eq(membershipApplications.id, applicationId)).limit(1);
  const app = rows[0];
  if (!app) return { ok: false as const, error: "Application not found." };
  if (app.status === "approved" || app.memberId) {
    return { ok: false as const, error: "Approved applications cannot be deleted — manage the member record instead." };
  }
  // members.applicationId has an FK to applications — block if a member references it
  const linked = await db.select({ id: members.id }).from(members).where(eq(members.applicationId, applicationId)).limit(1);
  if (linked[0]) {
    return { ok: false as const, error: "A member record references this application — it cannot be deleted." };
  }

  await db.delete(membershipApplications).where(eq(membershipApplications.id, applicationId));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "application.deleted",
    resourceType: "membership_application",
    resourceId: applicationId,
    metadata: { reference: app.reference, status: app.status },
  });

  revalidatePath("/admin/membership/applications");
  return { ok: true as const };
}
