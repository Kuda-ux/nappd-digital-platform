import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/public/page-header";
import { getDb, schema } from "@/db";
import { projects, programmes, provinces } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const db = getDb();
  const rows = await db.select().from(projects).where(eq(projects.slug, slug)).limit(1);
  const p = rows[0];
  if (!p || p.publicationStatus !== "published") return { title: "Project" };
  return { title: p.name, description: p.description?.slice(0, 160) ?? undefined };
}

export default async function ProjectDetailPage({ params }: Props) {
  const { slug } = await params;
  const db = getDb();
  const rows = await db
    .select({ project: projects, programme: programmes, province: provinces })
    .from(projects)
    .innerJoin(programmes, eq(projects.programmeId, programmes.id))
    .leftJoin(provinces, eq(projects.provinceId, provinces.id))
    .where(and(eq(projects.slug, slug), eq(projects.publicationStatus, "published")))
    .limit(1);
  const row = rows[0];
  if (!row) notFound();
  const { project: p, programme, province } = row;

  return (
    <>
      <PageHeader eyebrow={programme.name} title={p.name} description={p.description ?? undefined} />
      <article className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <Link href={`/programmes/${programme.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to programme
        </Link>
        <dl className="mt-8 grid gap-4 rounded-lg border border-border bg-card p-6 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Status</dt><dd className="mt-1 font-semibold capitalize">{p.status}</dd></div>
          <div><dt className="text-muted-foreground">Period</dt><dd className="mt-1 font-semibold">{p.startDate ? `${formatDate(p.startDate)} — ${p.endDate ? formatDate(p.endDate) : "ongoing"}` : "TBC"}</dd></div>
          <div><dt className="text-muted-foreground">Location</dt><dd className="mt-1 font-semibold">{p.location ?? province?.name ?? "National"}</dd></div>
        </dl>
        {p.objectives?.length > 0 && (
          <section className="mt-10">
            <h2 className="font-heading text-xl font-bold">Objectives</h2>
            <ul className="mt-3 list-disc space-y-2 pl-6 text-muted-foreground">{p.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
          </section>
        )}
        {p.expectedOutputs?.length > 0 && (
          <section className="mt-8">
            <h2 className="font-heading text-xl font-bold">Expected outputs</h2>
            <ul className="mt-3 list-disc space-y-2 pl-6 text-muted-foreground">{p.expectedOutputs.map((o, i) => <li key={i}>{o}</li>)}</ul>
          </section>
        )}
      </article>
    </>
  );
}
