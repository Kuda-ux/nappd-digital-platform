import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/public/page-header";
import { searchResources, getResourceCategories } from "@/server/repositories/public-content";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Resources",
  description: "NAPPD's digital resource library — publications, toolkits, research and training materials on psychosocial disability and inclusion.",
};

export const dynamic = "force-dynamic";

const FORMATS = ["pdf", "html", "audio", "video", "external_link", "document"];

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const [results, cats] = await Promise.all([
    searchResources({
      q: sp.q,
      categoryId: sp.category,
      format: sp.format,
      language: sp.language,
      year: sp.year ? Number(sp.year) : undefined,
      limit: 24,
    }),
    getResourceCategories(),
  ]);

  return (
    <>
      <PageHeader eyebrow="Knowledge hub" title="Resource Library" description="Searchable publications, policies, toolkits and training materials. Some resources are available to members only." />
      <section className="mx-auto max-w-[90rem] px-4 py-14 sm:px-6">
        <form className="rounded-lg border border-border bg-card p-6" method="get">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="sm:col-span-2">
              <label htmlFor="q" className="mb-1.5 block text-sm font-semibold">Search</label>
              <input id="q" name="q" defaultValue={sp.q ?? ""} placeholder="Keywords…" className="w-full rounded-md border border-border bg-white px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label htmlFor="category" className="mb-1.5 block text-sm font-semibold">Category</label>
              <select id="category" name="category" defaultValue={sp.category ?? ""} className="w-full rounded-md border border-border bg-white px-3 py-2.5 text-sm">
                <option value="">All</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="format" className="mb-1.5 block text-sm font-semibold">Format</label>
              <select id="format" name="format" defaultValue={sp.format ?? ""} className="w-full rounded-md border border-border bg-white px-3 py-2.5 text-sm">
                <option value="">All</option>
                {FORMATS.map((f) => <option key={f} value={f}>{f.replace("_", " ")}</option>)}
              </select>
            </div>
            <div className="flex items-end">
              <button type="submit" className="w-full rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">Search</button>
            </div>
          </div>
        </form>

        <p className="mt-6 text-sm text-muted-foreground" role="status">
          {results.length} resource{results.length === 1 ? "" : "s"} found
        </p>

        {results.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-border bg-card p-14 text-center">
            <h2 className="font-heading text-xl font-bold">No resources found</h2>
            <p className="mt-2 text-muted-foreground">Try different keywords or filters.</p>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-border rounded-lg border border-border bg-card">
            {results.map(({ resource: r, category }) => (
              <li key={r.id}>
                <Link href={`/resources/${r.slug}`} className="group flex flex-col gap-2 p-6 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg font-bold text-foreground group-hover:text-primary">{r.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[category?.name, r.publisher, r.author, r.publishedDate ? formatDate(r.publishedDate, { year: "numeric" }) : null].filter(Boolean).join(" · ")}
                    </p>
                    {r.description && <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{r.description}</p>}
                  </div>
                  <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-bold uppercase tracking-wide text-muted-foreground">{r.format.replace("_", " ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
