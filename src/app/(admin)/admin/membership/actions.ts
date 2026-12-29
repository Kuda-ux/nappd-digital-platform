"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import {
  members,
  membershipStatusHistory,
  eventRegistrations,
  eventWaitlist,
} from "@/db/schema";
import { eq, count } from "drizzle-orm";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const MEMBER_STATUSES = ["pending", "active", "lapsed", "suspended", "withdrawn"] as const;

const statusSchema = z.object({
  memberId: z.string().uuid(),
  status: z.enum(MEMBER_STATUSES),
  reason: z.string().max(1000).optional(),
});

export async function updateMemberStatus(formData: FormData) {
  const parsed = statusSchema.safeParse({
    memberId: formData.get("memberId"),
    status: formData.get("status"),
    reason: formData.get("reason") || undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("membership.approve").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const { memberId, status, reason } = parsed.data;

  const rows = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
  const member = rows[0];
  if (!member) return { ok: false as const, error: "Member not found." };
  if (member.status === status) return { ok: true as const };

  // Sequential writes — neon-http driver has no transaction support
  await db.update(members).set({ status, updatedAt: new Date() }).where(eq(members.id, memberId));
  await db.insert(membershipStatusHistory).values({
    memberId,
    fromStatus: member.status,
    toStatus: status,
    reason: reason?.trim() || null,
    changedBy: actor.id,
  });

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "membership.status_changed",
    resourceType: "member",
    resourceId: memberId,
    metadata: { from: member.status, to: status, memberNumber: member.memberNumber },
  });

  revalidatePath("/admin/membership");
  revalidatePath(`/admin/membership/${memberId}`);
  return { ok: true as const };
}

const detailsSchema = z.object({
  memberId: z.string().uuid(),
  firstName: z.string().max(100).optional(),
  lastName: z.string().max(100).optional(),
  email: z.string().email().max(320),
  phone: z.string().max(40).optional(),
  provinceId: z.string().uuid().optional().or(z.literal("")),
  districtId: z.string().uuid().optional().or(z.literal("")),
  membershipExpiresAt: z.string().optional(),
});

export async function updateMemberDetails(formData: FormData) {
  const parsed = detailsSchema.safeParse({
    memberId: formData.get("memberId"),
    firstName: formData.get("firstName") || undefined,
    lastName: formData.get("lastName") || undefined,
    email: formData.get("email"),
    phone: formData.get("phone") || undefined,
    provinceId: formData.get("provinceId") || undefined,
    districtId: formData.get("districtId") || undefined,
    membershipExpiresAt: formData.get("membershipExpiresAt") || undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid member details." };

  const actor = await requirePermission("membership.approve").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const d = parsed.data;

  const rows = await db.select({ id: members.id }).from(members).where(eq(members.id, d.memberId)).limit(1);
  if (!rows[0]) return { ok: false as const, error: "Member not found." };

  await db
    .update(members)
    .set({
      firstName: d.firstName?.trim() || null,
      lastName: d.lastName?.trim() || null,
      email: d.email.trim().toLowerCase(),
      phone: d.phone?.trim() || null,
      provinceId: d.provinceId || null,
      districtId: d.districtId || null,
      membershipExpiresAt: d.membershipExpiresAt || null,
      updatedAt: new Date(),
    })
    .where(eq(members.id, d.memberId));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "member.updated",
    resourceType: "member",
    resourceId: d.memberId,
    metadata: { email: d.email },
  });

  revalidatePath("/admin/membership");
  revalidatePath(`/admin/membership/${d.memberId}`);
  return { ok: true as const };
}

export async function deleteMember(formData: FormData) {
  const memberId = String(formData.get("memberId") ?? "");
  if (!z.string().uuid().safeParse(memberId).success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("membership.approve").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const rows = await db.select().from(members).where(eq(members.id, memberId)).limit(1);
  const member = rows[0];
  if (!member) return { ok: false as const, error: "Member not found." };

  // Guard: members with event registrations or waitlist entries cannot be deleted
  const [regs, waitlist] = await Promise.all([
    db.select({ c: count() }).from(eventRegistrations).where(eq(eventRegistrations.memberId, memberId)),
    db.select({ c: count() }).from(eventWaitlist).where(eq(eventWaitlist.memberId, memberId)),
  ]);
  const regCount = Number(regs[0]?.c ?? 0);
  const waitCount = Number(waitlist[0]?.c ?? 0);
  if (regCount + waitCount > 0) {
    return {
      ok: false as const,
      error: `Cannot delete: this member has ${regCount + waitCount} event registration(s)/waitlist entry. Set their status to "Withdrawn" instead.`,
    };
  }

  await db.delete(members).where(eq(members.id, memberId));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "member.deleted",
    resourceType: "member",
    resourceId: memberId,
    metadata: { memberNumber: member.memberNumber, email: member.email },
  });

  revalidatePath("/admin/membership");
  return { ok: true as const };
}
