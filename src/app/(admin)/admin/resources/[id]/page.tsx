import { getDb } from "@/db";
import { resources, resourceCategories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ResourceForm } from "./resource-form";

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
      <div>
        <Link href="/admin/resources" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All resources
        </Link>
        <h1 className="mt-3 font-heading text-3xl font-bold">{isNew ? "New resource" : resource!.title}</h1>
        <p className="mt-1 text-muted-foreground">
          {isNew ? "Add a document, link, or media item to the resource library." : `Slug: ${resource!.slug} · ${resource!.downloadCount} download(s)`}
        </p>
      </div>

      <ResourceForm resource={resource} categoryOptions={categoryOptions} />
    </div>
  );
}
