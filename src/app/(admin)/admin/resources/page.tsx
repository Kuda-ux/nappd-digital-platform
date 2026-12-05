import Link from "next/link";
import { getDb } from "@/db";
import { resources, resourceCategories } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-info/10 text-info",
  published: "bg-success/10 text-success",
  archived: "bg-muted text-muted-foreground",
};

const ACCESS_STYLES: Record<string, string> = {
  public: "bg-success/10 text-success",
  members: "bg-info/10 text-info",
  staff: "bg-warning/10 text-warning",
  restricted: "bg-destructive/10 text-destructive",
};

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();

  const rows = await db
    .select({ resource: resources, category: resourceCategories })
    .from(resources)
    .leftJoin(resourceCategories, eq(resources.categoryId, resourceCategories.id))
    .where(status ? eq(resources.status, status as never) : undefined)
    .orderBy(desc(resources.createdAt))
    .limit(200);

  const counts = await db
    .select({ status: resources.status, c: sql<number>`count(*)` })
    .from(resources)
    .groupBy(resources.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold">Resource library</h1>
          <p className="mt-1 text-muted-foreground">
            {rows.length} resource(s). Access level controls who can view each item.
          </p>
        </div>
        <Link
          href="/admin/resources/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90"
        >
          New resource
        </Link>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link
          href="/admin/resources"
          className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !status ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
        >
          All ({counts.reduce((a, b) => a + Number(b.c), 0)})
        </Link>
        {["draft", "scheduled", "published", "archived"].map((s) => {
          const c = counts.find((x) => x.status === s);
          return (
            <Link
              key={s}
              href={`/admin/resources?status=${s}`}
              className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold capitalize", status === s ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
            >
              {s} ({c ? Number(c.c) : 0})
            </Link>
          );
        })}
      </nav>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Resource</th>
              <th className="px-4 py-3 text-left font-semibold">Category</th>
              <th className="px-4 py-3 text-left font-semibold">Format</th>
              <th className="px-4 py-3 text-left font-semibold">Access</th>
              <th className="px-4 py-3 text-left font-semibold">Downloads</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">No resources yet.</td></tr>
            )}
            {rows.map(({ resource, category }) => (
              <tr key={resource.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3">
                  <span className="font-semibold">{resource.title}</span>
                  {resource.featured && <span className="ml-2 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">Featured</span>}
                  <span className="block text-xs text-muted-foreground">{resource.publisher ?? resource.author ?? ""}</span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{category?.name ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground uppercase">{resource.format}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", ACCESS_STYLES[resource.accessLevel] ?? "bg-muted")}>
                    {resource.accessLevel}
                  </span>
                </td>
                <td className="px-4 py-3">{resource.downloadCount}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLES[resource.status] ?? "bg-muted")}>
                    {resource.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/resources/${resource.id}`} className="text-sm font-semibold text-primary hover:underline">Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
