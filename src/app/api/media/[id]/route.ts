import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { mediaAssets } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Serves media asset bytes stored in the database.
 * Public assets are world-readable; members/staff assets require a session
 * with at least member-level access (any signed-in user).
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const rows = await db
    .select({
      mimeType: mediaAssets.mimeType,
      fileName: mediaAssets.fileName,
      accessLevel: mediaAssets.accessLevel,
      data: mediaAssets.data,
    })
    .from(mediaAssets)
    .where(eq(mediaAssets.id, id))
    .limit(1);

  const asset = rows[0];
  if (!asset?.data) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (asset.accessLevel !== "public") {
    const { getSessionUser } = await import("@/server/permissions");
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
  }

  const buffer = Buffer.from(asset.data, "base64");
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": asset.mimeType,
      "Content-Length": String(buffer.length),
      "Content-Disposition": `inline; filename="${asset.fileName.replace(/"/g, "")}"`,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
