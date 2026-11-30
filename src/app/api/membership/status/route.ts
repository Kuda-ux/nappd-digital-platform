import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/db";
import { membershipApplications } from "@/db/schema";
import { eq, and, ne } from "drizzle-orm";

// Public status lookup — returns minimal info only (no sensitive data).
// References are unguessable (NAPPD-YYYY-<10 random chars>).
export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref")?.trim().toUpperCase();
  if (!ref || ref.length < 10) {
    return NextResponse.json({ found: false }, { status: 400 });
  }
  const db = getDb();
  const rows = await db
    .select({
      status: membershipApplications.status,
      submittedAt: membershipApplications.submittedAt,
      createdAt: membershipApplications.createdAt,
    })
    .from(membershipApplications)
    .where(and(eq(membershipApplications.reference, ref), ne(membershipApplications.status, "draft")))
    .limit(1);
  if (!rows[0]) return NextResponse.json({ found: false });
  return NextResponse.json({ found: true, ...rows[0] });
}
