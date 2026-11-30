import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { membershipApplications, membershipCategories } from "@/db/schema";
import { eq } from "drizzle-orm";

const bodySchema = z.object({
  categoryId: z.string().uuid(),
  applicantType: z.enum(["individual", "organisation"]),
  firstName: z.string().max(100).optional().or(z.literal("")),
  lastName: z.string().max(100).optional().or(z.literal("")),
  organisationName: z.string().max(300).optional().or(z.literal("")),
  email: z.string().email().max(320),
  phone: z.string().max(40).optional().or(z.literal("")),
  preferredContact: z.string().max(20).default("email"),
  provinceId: z.string().uuid(),
  districtId: z.string().uuid().optional().or(z.literal("")),
  postalAddress: z.string().max(500).optional().or(z.literal("")),
  organisationType: z.string().max(100).optional().or(z.literal("")),
  registrationNumber: z.string().max(100).optional().or(z.literal("")),
  interests: z.array(z.string()).max(20).default([]),
  declarationAccepted: z.literal(true),
  privacyAcknowledged: z.literal(true),
});

export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
  }
  const d = parsed.data;

  try {
    const db = getDb();
    const cat = await db.select().from(membershipCategories).where(eq(membershipCategories.id, d.categoryId)).limit(1);
    if (!cat[0]?.isActive) {
      return NextResponse.json({ error: "Selected membership category is not available." }, { status: 400 });
    }

    // Generate unguessable reference: year + random suffix
    const year = new Date().getFullYear();
    const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
    const reference = `NAPPD-${year}-${suffix}`;

    const [app] = await db.insert(membershipApplications).values({
      reference,
      categoryId: d.categoryId,
      applicantType: d.applicantType,
      firstName: d.firstName || null,
      lastName: d.lastName || null,
      organisationName: d.organisationName || null,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      preferredContact: d.preferredContact,
      provinceId: d.provinceId,
      districtId: d.districtId || null,
      postalAddress: d.postalAddress || null,
      organisationType: d.organisationType || null,
      registrationNumber: d.registrationNumber || null,
      interests: d.interests,
      declarationAccepted: true,
      privacyNoticeVersion: "1.0-draft",
      status: "submitted",
      submittedAt: new Date(),
    }).returning({ id: membershipApplications.id, reference: membershipApplications.reference });

    const { sendEmail } = await import("@/server/services/email");
    await sendEmail({
      to: d.email,
      template: "membership-received",
      props: { name: d.firstName || d.organisationName || "there", reference: app.reference },
    }).catch(() => {});

    return NextResponse.json({ ok: true, reference: app.reference }, { status: 201 });
  } catch (err) {
    console.error("[membership/apply]", err);
    return NextResponse.json({ error: "Could not submit application. Please try again." }, { status: 500 });
  }
}
