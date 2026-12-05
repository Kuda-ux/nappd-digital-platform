import { getDb } from "@/db";
import { resources, resourceCategories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ResourceForm } from "./resource-form";
import { DetailHeader, StatusBadge } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function ResourceFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const isNew = id === "new";

  let resource: typeof resources.$inferSelect | null = null;
  const categoryOptions = await db
    .select({ id: resourceCategories.id, name: resourceCategories.name })
    .from(resourceCategories)
    .where(eq(resourceCategories.isActive, true));

  if (!isNew) {
    const rows = await db.select().from(resources).where(eq(resources.id, id)).limit(1);
    resource = rows[0] ?? null;
    if (!resource) notFound();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <DetailHeader
        back={{ href: "/admin/resources", label: "All resources" }}
        title={isNew ? "New resource" : resource!.title}
        badges={
          resource ? (
            <>
              <StatusBadge status={resource.status} />
              <StatusBadge status={resource.accessLevel} label={resource.accessLevel} />
            </>
          ) : undefined
        }
        description={
          isNew
            ? "Add a document, link, or media item to the resource library."
            : `Slug: ${resource!.slug} · ${resource!.downloadCount} download(s)`
        }
      />

      <ResourceForm resource={resource} categoryOptions={categoryOptions} />
    </div>
  );
}
