import { getDb } from "@/db";
import { posts, postCategories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatDate } from "@/lib/utils";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PostForm } from "./post-form";

export const dynamic = "force-dynamic";

export default async function PostFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const isNew = id === "new";

  let post: typeof posts.$inferSelect | null = null;
  const categoryOptions = await db.select({ id: postCategories.id, name: postCategories.name }).from(postCategories);

  if (!isNew) {
    const rows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
    post = rows[0] ?? null;
    if (!post) notFound();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/admin/news" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All articles
        </Link>
        <h1 className="mt-3 font-heading text-3xl font-bold">{isNew ? "New article" : post!.title}</h1>
        <p className="mt-1 text-muted-foreground">
          {isNew ? "Write a news article or update." : `Slug: ${post!.slug} · Updated ${formatDate(post!.updatedAt)}`}
        </p>
      </div>

      <PostForm post={post} categoryOptions={categoryOptions} />
    </div>
  );
}
