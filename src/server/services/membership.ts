import { getDb, schema } from "@/db";
import {
  membershipApplications,
  members,
  memberOrganisations,
  membershipStatusHistory,
  membershipCategories,
  auditLogs,
  user,
} from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { sendEmail } from "@/server/services/email";

export type ReviewAction = "approve" | "decline" | "request_info" | "start_review";

async function audit(
  actorUserId: string,
  actorEmail: string,
  action:
    | "membership.application_reviewed"
    | "membership.application_approved"
    | "membership.application_declined",
  resourceId: string,
  metadata?: Record<string, unknown>
) {
  const db = getDb();
  await db.insert(auditLogs).values({
    actorUserId,
    actorEmail,
    action,
    resourceType: "membership_application",
    resourceId,
    metadata: metadata ?? null,
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function nextMemberNumber(tx: any): Promise<string> {
  // Sequential, unguessable-enough membership numbers: NAPPD-M-000123
  const year = new Date().getFullYear();
  const [{ c }] = await tx
    .select({ c: sql<number>`count(*)` })
    .from(members)
    .where(sql`${members.memberNumber} like ${`NAPPD-M-%`}`);
  return `NAPPD-M-${String(Number(c) + 1).padStart(6, "0")}`;
}

/**
 * Apply a review decision to a membership application inside a transaction.
 * On approval, creates the member record (and organisation record for org
 * applicants) and links them back to the application.
 */
export async function reviewApplication(opts: {
  applicationId: string;
  action: ReviewAction;
  actorUserId: string;
  actorEmail: string;
  reason?: string;
  infoNote?: string;
}) {
  const db = getDb();

  return db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(membershipApplications)
      .where(eq(membershipApplications.id, opts.applicationId))
      .limit(1);
    const app = rows[0];
    if (!app) throw new Error("Application not found.");
    if (["approved", "declined", "withdrawn"].includes(app.status)) {
      throw new Error(`Application is already ${app.status}.`);
    }

    const now = new Date();

    if (opts.action === "start_review") {
      await tx
        .update(membershipApplications)
        .set({ status: "under_review", reviewedBy: opts.actorUserId, updatedAt: now })
        .where(eq(membershipApplications.id, app.id));
      await audit(opts.actorUserId, opts.actorEmail, "membership.application_reviewed", app.id, { action: "start_review" });
      return { status: "under_review" as const };
    }

    if (opts.action === "request_info") {
      if (!opts.infoNote?.trim()) throw new Error("A note describing the requested information is required.");
      await tx
        .update(membershipApplications)
        .set({
          status: "info_requested",
          reviewedBy: opts.actorUserId,
          reviewedAt: now,
          infoRequestedNote: opts.infoNote.trim(),
          updatedAt: now,
        })
        .where(eq(membershipApplications.id, app.id));
      await audit(opts.actorUserId, opts.actorEmail, "membership.application_reviewed", app.id, { action: "request_info" });
      await sendEmail({
        to: app.email,
        template: "membership-info-requested",
        props: {
          name: app.firstName || app.organisationName || "there",
          reference: app.reference,
          note: opts.infoNote.trim(),
        },
      }).catch(() => {});
      return { status: "info_requested" as const };
    }

    if (opts.action === "decline") {
      await tx
        .update(membershipApplications)
        .set({
          status: "declined",
          reviewedBy: opts.actorUserId,
          reviewedAt: now,
          decisionReason: opts.reason?.trim() || null,
          updatedAt: now,
        })
        .where(eq(membershipApplications.id, app.id));
      await audit(opts.actorUserId, opts.actorEmail, "membership.application_declined", app.id, {
        reason: opts.reason ?? null,
      });
      await sendEmail({
        to: app.email,
        template: "membership-declined",
        props: { name: app.firstName || app.organisationName || "there", reference: app.reference },
      }).catch(() => {});
      return { status: "declined" as const };
    }

    // approve — create member (and organisation for org applicants) atomically
    // Link to an existing portal account when one exists for this email.
    let linkedUserId = app.userId;
    if (!linkedUserId) {
      const account = await tx
        .select({ id: user.id })
        .from(user)
        .where(sql`lower(${user.email}) = lower(${app.email})`)
        .limit(1);
      linkedUserId = account[0]?.id ?? null;
    }

    let organisationId: string | null = null;
    if (app.applicantType === "organisation" && app.organisationName) {
      const [org] = await tx
        .insert(memberOrganisations)
        .values({
          name: app.organisationName,
          organisationType: app.organisationType,
          registrationNumber: app.registrationNumber,
          provinceId: app.provinceId,
          districtId: app.districtId,
          email: app.email,
          phone: app.phone,
          status: "active",
          joinedAt: now.toISOString().slice(0, 10),
        })
        .returning({ id: memberOrganisations.id });
      organisationId = org.id;
    }

    const memberNumber = await nextMemberNumber(tx);
    const [member] = await tx
      .insert(members)
      .values({
        memberNumber,
        categoryId: app.categoryId,
        userId: linkedUserId,
        firstName: app.applicantType === "individual" ? app.firstName : null,
        lastName: app.applicantType === "individual" ? app.lastName : null,
        email: app.email,
        phone: app.phone,
        provinceId: app.provinceId,
        districtId: app.districtId,
        status: "active",
        joinedAt: now.toISOString().slice(0, 10),
        organisationId,
        applicationId: app.id,
      })
      .returning({ id: members.id });

    await tx
      .update(membershipApplications)
      .set({
        status: "approved",
        reviewedBy: opts.actorUserId,
        reviewedAt: now,
        decisionReason: opts.reason?.trim() || null,
        memberId: member.id,
        organisationId,
        updatedAt: now,
      })
      .where(eq(membershipApplications.id, app.id));

    await tx.insert(membershipStatusHistory).values({
      memberId: member.id,
      organisationId,
      fromStatus: null,
      toStatus: "active",
      reason: `Application ${app.reference} approved`,
      changedBy: opts.actorUserId,
    });

    await audit(opts.actorUserId, opts.actorEmail, "membership.application_approved", app.id, {
      memberId: member.id,
      memberNumber,
      organisationId,
    });

    await sendEmail({
      to: app.email,
      template: "membership-approved",
      props: {
        name: app.firstName || app.organisationName || "there",
        reference: app.reference,
        memberNumber,
      },
    }).catch(() => {});

    return { status: "approved" as const, memberNumber };
  });
}
