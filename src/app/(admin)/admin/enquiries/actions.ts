"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { enquiries, enquiryNotes } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const STATUSES = ["new", "assigned", "in_progress", "resolved", "closed"] as const;

const updateSchema = z.object({
  enquiryId: z.string().uuid(),
  status: z.enum(STATUSES).optional(),
  note: z.string().max(5000).optional(),
});

export async function updateEnquiry(formData: FormData) {
  const parsed = updateSchema.safeParse({
    enquiryId: formData.get("enquiryId"),
    status: formData.get("status") || undefined,
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("enquiries.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const { enquiryId, status, note } = parsed.data;

  const rows = await db.select().from(enquiries).where(eq(enquiries.id, enquiryId)).limit(1);
  const enquiry = rows[0];
  if (!enquiry) return { ok: false as const, error: "Enquiry not found." };

  const now = new Date();

  if (status && status !== enquiry.status) {
    await db
      .update(enquiries)
      .set({
        status,
        assignedTo: status === "assigned" || status === "in_progress" ? actor.id : enquiry.assignedTo,
        resolvedAt: status === "resolved" || status === "closed" ? now : enquiry.resolvedAt,
        updatedAt: now,
      })
      .where(eq(enquiries.id, enquiryId));
    await logAudit({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: status === "resolved" ? "enquiry.resolved" : "enquiry.assigned",
      resourceType: "enquiry",
      resourceId: enquiryId,
      metadata: { from: enquiry.status, to: status },
    });
  }

  if (note?.trim()) {
    await db.insert(enquiryNotes).values({
      enquiryId,
      authorId: actor.id,
      note: note.trim(),
      isInternal: true,
    });
  }

  revalidatePath("/admin/enquiries");
  revalidatePath(`/admin/enquiries/${enquiryId}`);
  return { ok: true as const };
}

const editSchema = z.object({
  enquiryId: z.string().uuid(),
  name: z.string().min(2).max(200),
  email: z.string().email().max(320).optional().or(z.literal("")),
  phone: z.string().max(40).optional(),
  preferredContact: z.string().max(40).optional(),
  subject: z.string().min(2).max(300),
  category: z.string().max(60).optional(),
  message: z.string().min(1).max(10000),
});

/** Staff corrections to the enquiry content itself. */
export async function updateEnquiryDetails(formData: FormData) {
  const parsed = editSchema.safeParse({
    enquiryId: formData.get("enquiryId"),
    name: formData.get("name"),
    email: formData.get("email") || undefined,
    phone: formData.get("phone") || undefined,
    preferredContact: formData.get("preferredContact") || undefined,
    subject: formData.get("subject"),
    category: formData.get("category") || undefined,
    message: formData.get("message"),
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid enquiry details." };

  const actor = await requirePermission("enquiries.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const d = parsed.data;

  const rows = await db.select({ id: enquiries.id }).from(enquiries).where(eq(enquiries.id, d.enquiryId)).limit(1);
  if (!rows[0]) return { ok: false as const, error: "Enquiry not found." };

  await db
    .update(enquiries)
    .set({
      name: d.name.trim(),
      email: d.email?.trim().toLowerCase() || null,
      phone: d.phone?.trim() || null,
      preferredContact: d.preferredContact || "email",
      subject: d.subject.trim(),
      category: d.category?.trim() || "general",
      message: d.message.trim(),
      updatedAt: new Date(),
    })
    .where(eq(enquiries.id, d.enquiryId));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "enquiry.updated",
    resourceType: "enquiry",
    resourceId: d.enquiryId,
    metadata: { subject: d.subject },
  });

  revalidatePath("/admin/enquiries");
  revalidatePath(`/admin/enquiries/${d.enquiryId}`);
  return { ok: true as const };
}

export async function deleteEnquiry(formData: FormData) {
  const enquiryId = String(formData.get("enquiryId") ?? "");
  if (!z.string().uuid().safeParse(enquiryId).success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("enquiries.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const rows = await db.select().from(enquiries).where(eq(enquiries.id, enquiryId)).limit(1);
  const enquiry = rows[0];
  if (!enquiry) return { ok: false as const, error: "Enquiry not found." };

  await db.delete(enquiries).where(eq(enquiries.id, enquiryId));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "enquiry.deleted",
    resourceType: "enquiry",
    resourceId: enquiryId,
    metadata: { subject: enquiry.subject, status: enquiry.status },
  });

  revalidatePath("/admin/enquiries");
  return { ok: true as const };
}
