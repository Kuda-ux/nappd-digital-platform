import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/permissions";
import { getDb } from "@/db";
import { resources, resourceCategories } from "@/db/schema";
import { eq, desc, and, inArray, sql } from "drizzle-orm";
import { formatDate, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MemberResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/member/resources");

  const { category } = await searchParams;
  const db = getDb();

  // Members can see public + members-level resources (never staff/restricted)
  const rows = await db
    .select({ resource: resources, categoryName: resourceCategories.name })
    .from(resources)
    .leftJoin(resourceCategories, eq(resources.categoryId, resourceCategories.id))
    .where(
      and(
        eq(resources.status, "published"),
        inArray(resources.accessLevel, ["public", "members"]),
        category ? eq(resourceCategories.slug, category) : undefined
      )
    )
    .orderBy(desc(resources.featured), desc(resources.publishedDate))
    .limit(200);

  const categories = await db
    .select({ slug: resourceCategories.slug, name: resourceCategories.name, c: sql<number>`count(*)` })
    .from(resourceCategories)
    .innerJoin(resources, eq(resources.categoryId, resourceCategories.id))
    .where(and(eq(resources.status, "published"), inArray(resources.accessLevel, ["public", "members"])))
    .groupBy(resourceCategories.slug, resourceCategories.name);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Resource library</h1>
        <p className="mt-1 text-muted-foreground">
          Documents and materials for NAPPD members. {rows.length} item(s) available to you.
        </p>
      </div>

      {categories.length > 0 && (
        <nav aria-label="Filter by category" className="flex flex-wrap gap-2">
          <a
            href="/member/resources"
            className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !category ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
          >
            All
          </a>
          {categories.map((c) => (
            <a
              key={c.slug}
              href={`/member/resources?category=${c.slug}`}
              className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", category === c.slug ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
            >
              {c.name} ({Number(c.c)})
            </a>
          ))}
        </nav>
      )}

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center text-muted-foreground">
          No resources available in this category yet.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {rows.map(({ resource, categoryName }) => (
            <li key={resource.id} className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading font-bold">{resource.title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {categoryName ?? "General"} · {resource.format.toUpperCase()}
                    {resource.accessLevel === "members" && " · Members only"}
                  </p>
                </div>
                {resource.featured && <span className="rounded bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">Featured</span>}
              </div>
              {resource.description && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{resource.description}</p>}
              <p className="mt-3 text-xs text-muted-foreground">
                {resource.publisher ?? resource.author ?? "NAPPD"}
                {resource.publishedDate ? ` · ${formatDate(resource.publishedDate)}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
