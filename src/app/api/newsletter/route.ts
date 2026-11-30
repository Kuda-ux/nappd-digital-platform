import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { newsletterSubscriptions } from "@/db/schema";

const bodySchema = z.object({
  email: z.string().email().max(320),
});

export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  try {
    const db = getDb();
    await db.insert(newsletterSubscriptions).values({
      email: parsed.data.email.toLowerCase(),
      consentAt: new Date(),
      unsubscribeToken: crypto.randomUUID(),
    }).onConflictDoNothing({ target: newsletterSubscriptions.email });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[newsletter]", err);
    return NextResponse.json({ error: "Subscription failed." }, { status: 500 });
  }
}
