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
