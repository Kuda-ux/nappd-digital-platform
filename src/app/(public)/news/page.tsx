import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/public/page-header";
import { getPublishedPosts } from "@/server/repositories/public-content";
import { postCategories } from "@/db/schema";
import { getDb as db2 } from "@/db";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "News and Activities",
  description: "Latest news, announcements and advocacy updates from NAPPD Zimbabwe.",
};

export const dynamic = "force-dynamic";

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const sp = await searchParams;
  const db = db2();
  const [posts, cats] = await Promise.all([
    getPublishedPosts({ categorySlug: sp.category, limit: 24 }),
    db.select().from(postCategories),
  ]);

  return (
    <>
      <PageHeader eyebrow="Newsroom" title="News and Activities" description="Announcements, advocacy updates, event reports and stories from NAPPD's work across Zimbabwe." />
      <section className="mx-auto max-w-[90rem] px-4 py-14 sm:px-6">
        <nav aria-label="Categories" className="flex flex-wrap gap-2">
          <Link href="/news" className={`rounded-full border px-4 py-2 text-sm font-semibold ${!sp.category ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary"}`}>All</Link>
          {cats.map((c) => (
            <Link key={c.id} href={`/news?category=${c.slug}`} className={`rounded-full border px-4 py-2 text-sm font-semibold ${sp.category === c.slug ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary"}`}>{c.name}</Link>
          ))}
        </nav>

        {posts.length === 0 ? (
          <p className="mt-14 rounded-lg border border-dashed border-border bg-card p-14 text-center text-muted-foreground">No articles published yet.</p>
        ) : (
          <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map(({ post, category }) => (
              <li key={post.id}>
                <Link href={`/news/${post.slug}`} className="group block">
                  <p className="text-xs font-semibold uppercase tracking-wide text-secondary">
                    {category?.name ?? "News"} · {formatDate(post.publishedAt)}
                  </p>
                  <h2 className="mt-2 font-heading text-xl font-bold leading-snug text-foreground group-hover:text-primary">{post.title}</h2>
                  {post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
