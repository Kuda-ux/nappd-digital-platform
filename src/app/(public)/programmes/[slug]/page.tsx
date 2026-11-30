import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { PageHeader } from "@/components/public/page-header";
import { getProgrammeBySlug, getProjectsByProgramme, getThematicAreas, getProvinces } from "@/server/repositories/public-content";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProgrammeBySlug(slug);
  if (!p) return { title: "Programme" };
  return {
    title: p.name,
    description: p.description?.slice(0, 160) ?? undefined,
    openGraph: { title: p.name, description: p.description?.slice(0, 160) },
  };
}

export default async function ProgrammeDetailPage({ params }: Props) {
  const { slug } = await params;
  const programme = await getProgrammeBySlug(slug);
  if (!programme) notFound();

  const [projects, areas, provs] = await Promise.all([
    getProjectsByProgramme(programme.id),
    getThematicAreas(),
    getProvinces(),
  ]);
  const area = areas.find((a) => a.id === programme.thematicAreaId);
  const province = provs.find((p) => p.id === programme.provinceId);

  return (
    <>
      <PageHeader eyebrow={area?.name ?? "Programme"} title={programme.name} description={programme.description ?? undefined} />
      <article className="mx-auto max-w-[90rem] px-4 py-14 sm:px-6">
        <Link href="/programmes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All programmes
        </Link>

        <dl className="mt-8 grid gap-4 rounded-lg border border-border bg-card p-6 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Status</dt><dd className="mt-1 font-semibold capitalize">{programme.status}</dd></div>
          <div><dt className="text-muted-foreground">Period</dt><dd className="mt-1 font-semibold">{programme.startDate ? `${formatDate(programme.startDate)} — ${programme.endDate ? formatDate(programme.endDate) : "ongoing"}` : "TBC"}</dd></div>
          <div><dt className="text-muted-foreground">Location</dt><dd className="mt-1 flex items-center gap-1.5 font-semibold"><MapPin className="h-4 w-4" aria-hidden="true" />{province?.name ?? "National"}</dd></div>
        </dl>

        {programme.objectives?.length > 0 && (
          <section className="mt-12">
            <h2 className="font-heading text-2xl font-bold">Objectives</h2>
            <ul className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">
              {programme.objectives.map((o, i) => <li key={i}>{o}</li>)}
            </ul>
          </section>
        )}

        {projects.length > 0 && (
          <section className="mt-14">
            <h2 className="font-heading text-2xl font-bold">Projects under this programme</h2>
            <ul className="mt-6 grid gap-5 md:grid-cols-2">
              {projects.map((proj) => (
                <li key={proj.id} className="rounded-lg border border-border bg-card p-6">
                  <h3 className="font-heading text-lg font-bold">
                    <Link href={`/projects/${proj.slug}`} className="hover:text-secondary">{proj.name}</Link>
                  </h3>
                  {proj.description && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{proj.description}</p>}
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground capitalize">{proj.status}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-14 flex flex-wrap gap-3">
          <Link href="/contact" className="inline-flex items-center gap-1.5 rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">
            Get involved <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </article>
    </>
  );
}
