import { NextRequest, NextResponse } from "next/server";
import { getDb, schema } from "@/db";
import { districts } from "@/db/schema";
import { eq, asc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const provinceId = req.nextUrl.searchParams.get("provinceId");
  if (!provinceId) return NextResponse.json({ districts: [] });
  const db = getDb();
  const rows = await db.select({ id: districts.id, name: districts.name })
    .from(districts).where(eq(districts.provinceId, provinceId)).orderBy(asc(districts.name));
  return NextResponse.json({ districts: rows });
}
