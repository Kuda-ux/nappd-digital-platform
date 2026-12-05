import Link from "next/link";
import { getDb } from "@/db";
import { posts, postCategories } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatDate, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-info/10 text-info",
  published: "bg-success/10 text-success",
  archived: "bg-muted text-muted-foreground",
};

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();

  const rows = await db
    .select({ post: posts, category: postCategories })
    .from(posts)
    .leftJoin(postCategories, eq(posts.categoryId, postCategories.id))
    .where(status ? eq(posts.status, status as never) : undefined)
    .orderBy(desc(posts.updatedAt))
    .limit(200);

  const counts = await db
    .select({ status: posts.status, c: sql<number>`count(*)` })
    .from(posts)
    .groupBy(posts.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold">News & articles</h1>
          <p className="mt-1 text-muted-foreground">
            {rows.length} article(s). Published posts appear on the public news page.
          </p>
        </div>
        <Link
          href="/admin/news/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90"
        >
          New article
        </Link>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link
          href="/admin/news"
          className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !status ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
        >
          All ({counts.reduce((a, b) => a + Number(b.c), 0)})
        </Link>
        {["draft", "scheduled", "published", "archived"].map((s) => {
          const c = counts.find((x) => x.status === s);
          return (
            <Link
              key={s}
              href={`/admin/news?status=${s}`}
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
              <th className="px-4 py-3 text-left font-semibold">Title</th>
              <th className="px-4 py-3 text-left font-semibold">Category</th>
              <th className="px-4 py-3 text-left font-semibold">Author</th>
              <th className="px-4 py-3 text-left font-semibold">Published</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No articles yet.</td></tr>
            )}
            {rows.map(({ post, category }) => (
              <tr key={post.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3">
                  <span className="font-semibold">{post.title}</span>
                  {post.isFeatured && <span className="ml-2 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">Featured</span>}
                  <span className="block font-mono text-xs text-muted-foreground">{post.slug}</span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{category?.name ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{post.authorName ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{post.publishedAt ? formatDate(post.publishedAt) : "—"}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLES[post.status] ?? "bg-muted")}>
                    {post.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/news/${post.id}`} className="text-sm font-semibold text-primary hover:underline">Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
