import { NextResponse } from "next/server";
import { getDb, schema } from "@/db";
import { membershipCategories, provinces } from "@/db/schema";
import { eq, asc } from "drizzle-orm";

export async function GET() {
  const db = getDb();
  const [cats, provs] = await Promise.all([
    db.select({ id: membershipCategories.id, key: membershipCategories.key, name: membershipCategories.name, requiresOrganisation: membershipCategories.requiresOrganisation })
      .from(membershipCategories).where(eq(membershipCategories.isActive, true)).orderBy(asc(membershipCategories.sortOrder)),
    db.select({ id: provinces.id, name: provinces.name }).from(provinces).orderBy(asc(provinces.sortOrder)),
  ]);
  return NextResponse.json({ categories: cats, provinces: provs });
}
