import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { enquiries } from "@/db/schema";

const bodySchema = z.object({
  name: z.string().min(2).max(200),
  email: z.string().email().max(320),
  phone: z.string().max(40).optional().or(z.literal("")),
  subject: z.string().min(2).max(300),
  category: z.string().max(60),
  message: z.string().min(10).max(10000),
  privacyAcknowledged: z.union([z.literal("true"), z.literal("on"), z.boolean()]),
});

// Simple in-memory rate limit (per-instance). For production, use a durable
// store (e.g. Upstash Redis) — see docs/SECURITY.md.
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= 5) return true;
  arr.push(now);
  hits.set(ip, arr);
  return false;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json({ error: "Too many enquiries. Please try again later." }, { status: 429 });
  }
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please complete all required fields correctly." }, { status: 400 });
  }
  const d = parsed.data;
  if (d.privacyAcknowledged !== true && d.privacyAcknowledged !== "true" && d.privacyAcknowledged !== "on") {
    return NextResponse.json({ error: "Privacy acknowledgement is required." }, { status: 400 });
  }

  try {
    const db = getDb();
    const [enquiry] = await db
      .insert(enquiries)
      .values({
        name: d.name,
        email: d.email,
        phone: d.phone || null,
        subject: d.subject,
        category: d.category,
        message: d.message,
        privacyAcknowledged: true,
      })
      .returning({ id: enquiries.id });

    const { sendEmail } = await import("@/server/services/email");
    await sendEmail({
      to: d.email,
      template: "enquiry-acknowledgement",
      props: { name: d.name, reference: enquiry.id.slice(0, 8).toUpperCase() },
    }).catch(() => {});

    return NextResponse.json({ ok: true, reference: enquiry.id.slice(0, 8).toUpperCase() });
  } catch (err) {
    console.error("[contact]", err);
    return NextResponse.json({ error: "Could not submit enquiry. Please try again." }, { status: 500 });
  }
}
