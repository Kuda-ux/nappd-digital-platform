import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/public/page-header";
import { getPublishedProgrammes, getThematicAreas } from "@/server/repositories/public-content";
import { formatDate, cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Programmes and Projects",
  description: "Explore NAPPD's programmes and projects advancing disability rights and inclusion in Zimbabwe.",
};

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  planned: "Planned",
  completed: "Completed",
  suspended: "Suspended",
};

export default async function ProgrammesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; area?: string }>;
}) {
  const sp = await searchParams;
  const [programmes, areas] = await Promise.all([getPublishedProgrammes(), getThematicAreas()]);

  const filtered = programmes.filter((p) => {
    if (sp.status && p.status !== sp.status) return false;
    if (sp.area && p.thematicAreaId !== sp.area) return false;
    return true;
  });

  return (
    <>
      <PageHeader
        eyebrow="Our work"
        title="Programmes and Projects"
        description="NAPPD's programmes and projects — advancing disability rights, inclusion and community-based recovery across Zimbabwe."
      />
      <section className="mx-auto max-w-[90rem] px-4 py-14 sm:px-6">
        {/* Filters */}
        <form className="flex flex-wrap items-end gap-4" method="get">
          <div>
            <label htmlFor="status" className="mb-1.5 block text-sm font-semibold">Status</label>
            <select id="status" name="status" defaultValue={sp.status ?? ""} className="rounded-md border border-border bg-white px-3 py-2.5 text-sm">
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="area" className="mb-1.5 block text-sm font-semibold">Thematic area</label>
            <select id="area" name="area" defaultValue={sp.area ?? ""} className="rounded-md border border-border bg-white px-3 py-2.5 text-sm">
              <option value="">All areas</option>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <button type="submit" className="rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">
            Filter
          </button>
        </form>

        {filtered.length === 0 ? (
          <div className="mt-14 rounded-lg border border-dashed border-border bg-card p-14 text-center">
            <h2 className="font-heading text-xl font-bold">No programmes found</h2>
            <p className="mt-2 text-muted-foreground">Try adjusting your filters, or check back soon.</p>
          </div>
        ) : (
          <ul className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => {
              const area = areas.find((a) => a.id === p.thematicAreaId);
              return (
                <li key={p.id} className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-lg">
                  <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                    <Image src="/images/photos/programme-workshop.jpg" alt="" fill className="object-cover" sizes="33vw" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                      <span className={cn("rounded-full px-2.5 py-1", p.status === "active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground")}>
                        {STATUS_LABELS[p.status] ?? p.status}
                      </span>
                      {area && <span className="text-muted-foreground">{area.name}</span>}
                    </div>
                    <h2 className="mt-3 font-heading text-xl font-bold">
                      <Link href={`/programmes/${p.slug}`} className="hover:text-secondary">{p.name}</Link>
                    </h2>
                    {p.description && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{p.description}</p>}
                    <p className="mt-3 text-xs text-muted-foreground">
                      {p.startDate ? `${formatDate(p.startDate)} — ${p.endDate ? formatDate(p.endDate) : "ongoing"}` : "Dates TBC"}
                    </p>
                    <Link href={`/programmes/${p.slug}`} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-bold text-primary hover:text-secondary">
                      Learn more <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
