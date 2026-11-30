import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, FileText } from "lucide-react";
import { PageHeader } from "@/components/public/page-header";
import { getResourceBySlug } from "@/server/repositories/public-content";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const row = await getResourceBySlug(slug);
  if (!row) return { title: "Resource" };
  return { title: row.resource.seoTitle ?? row.resource.title, description: row.resource.seoDescription ?? row.resource.description?.slice(0, 160) ?? undefined };
}

export default async function ResourceDetailPage({ params }: Props) {
  const { slug } = await params;
  const row = await getResourceBySlug(slug);
  if (!row) notFound();
  const { resource: r, category } = row;

  return (
    <>
      <PageHeader eyebrow={category?.name ?? "Resource"} title={r.title} description={r.description ?? undefined} />
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <Link href="/resources" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All resources
        </Link>
        <dl className="mt-8 grid gap-4 rounded-lg border border-border bg-card p-6 text-sm sm:grid-cols-2">
          {r.publisher && <div><dt className="text-muted-foreground">Publisher</dt><dd className="font-semibold">{r.publisher}</dd></div>}
          {r.author && <div><dt className="text-muted-foreground">Author</dt><dd className="font-semibold">{r.author}</dd></div>}
          {r.publishedDate && <div><dt className="text-muted-foreground">Published</dt><dd className="font-semibold">{formatDate(r.publishedDate)}</dd></div>}
          <div><dt className="text-muted-foreground">Format</dt><dd className="font-semibold capitalize">{r.format.replace("_", " ")}</dd></div>
          {r.language && <div><dt className="text-muted-foreground">Language</dt><dd className="font-semibold uppercase">{r.language}</dd></div>}
          {r.licence && <div><dt className="text-muted-foreground">Licence</dt><dd className="font-semibold">{r.licence}</dd></div>}
        </dl>
        {r.accessibilityInfo && (
          <div className="mt-6 rounded-md border border-border bg-muted/40 p-5">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-secondary">Accessibility</h2>
            <p className="mt-2 text-sm text-foreground">{r.accessibilityInfo}</p>
          </div>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          {r.externalUrl ? (
            <a href={r.externalUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open resource
            </a>
          ) : r.mediaId ? (
            <Link href={`/api/files/${r.mediaId}`} className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">
              <Download className="h-4 w-4" aria-hidden="true" /> Download
            </Link>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-md bg-muted px-5 py-2.5 text-sm font-semibold text-muted-foreground">
              <FileText className="h-4 w-4" aria-hidden="true" /> File pending upload
            </span>
          )}
        </div>
      </article>
    </>
  );
}
