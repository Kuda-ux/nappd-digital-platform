import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPostBySlug, getPublishedPosts } from "@/server/repositories/public-content";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const row = await getPostBySlug(slug);
  if (!row) return { title: "News" };
  return {
    title: row.post.seoTitle ?? row.post.title,
    description: row.post.seoDescription ?? row.post.excerpt ?? undefined,
    openGraph: { title: row.post.title, description: row.post.excerpt ?? undefined, type: "article", publishedTime: row.post.publishedAt?.toISOString() },
  };
}

export default async function NewsDetailPage({ params }: Props) {
  const { slug } = await params;
  const row = await getPostBySlug(slug);
  if (!row) notFound();
  const { post, category } = row;
  const related = (await getPublishedPosts({ limit: 4 })).filter((r) => r.post.id !== post.id).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt ?? undefined,
    datePublished: post.publishedAt?.toISOString(),
    author: post.authorName ? { "@type": "Organization", name: post.authorName } : undefined,
    publisher: { "@type": "Organization", name: "NAPPD Zimbabwe" },
  };

  return (
    <article className="mx-auto max-w-[90rem] px-4 py-14 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-3xl">
        <Link href="/news" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All news
        </Link>
        <p className="mt-8 text-sm font-semibold uppercase tracking-wide text-secondary">
          {category?.name ?? "News"} · {formatDate(post.publishedAt)}
          {post.authorName ? ` · ${post.authorName}` : ""}
        </p>
        <h1 className="mt-3 font-heading text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">{post.title}</h1>
        {post.excerpt && <p className="mt-5 text-xl text-muted-foreground">{post.excerpt}</p>}
        <div className="prose-nappd mt-10 text-foreground" dangerouslySetInnerHTML={{ __html: post.body ?? "" }} />
      </div>
      {related.length > 0 && (
        <aside className="mx-auto mt-16 max-w-4xl border-t border-border pt-10">
          <h2 className="font-heading text-xl font-bold">Related articles</h2>
          <ul className="mt-4 grid gap-6 sm:grid-cols-3">
            {related.map(({ post: r }) => (
              <li key={r.id}>
                <Link href={`/news/${r.slug}`} className="group">
                  <h3 className="font-heading font-bold leading-snug text-foreground group-hover:text-primary">{r.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDate(r.publishedAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </article>
  );
}
