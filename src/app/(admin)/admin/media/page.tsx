import { getDb } from "@/db";
import { mediaAssets } from "@/db/schema";
import { desc } from "drizzle-orm";
import { Images } from "lucide-react";
import { PageHeader, Card, EmptyState } from "@/components/admin/ui";
import { MediaManager, type MediaItem } from "./media-manager";

export const dynamic = "force-dynamic";

export default async function MediaPage() {
  const db = getDb();
  const rows = await db
    .select({
      id: mediaAssets.id,
      fileName: mediaAssets.fileName,
      mimeType: mediaAssets.mimeType,
      fileSize: mediaAssets.fileSize,
      width: mediaAssets.width,
      height: mediaAssets.height,
      altText: mediaAssets.altText,
      caption: mediaAssets.caption,
      source: mediaAssets.source,
      licence: mediaAssets.licence,
      consentStatus: mediaAssets.consentStatus,
      accessLevel: mediaAssets.accessLevel,
      createdAt: mediaAssets.createdAt,
    })
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt))
    .limit(500);

  const items: MediaItem[] = rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    accessLevel: r.accessLevel as MediaItem["accessLevel"],
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Media Library"
        description="Upload and manage images and documents used across the website. Copy the file URL to use an asset anywhere."
      />
      <Card className="p-5">
        {items.length === 0 ? (
          <EmptyState
            icon={Images}
            title="No media yet"
            description="Upload your first image or document using the form below."
          />
        ) : null}
        <MediaManager items={items} />
      </Card>
    </div>
  );
}
