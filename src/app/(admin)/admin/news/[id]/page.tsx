import { getDb } from "@/db";
import { posts, postCategories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatDate } from "@/lib/utils";
import { notFound } from "next/navigation";
import { PostForm } from "./post-form";
import { DetailHeader, StatusBadge } from "@/components/admin/ui";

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
      <DetailHeader
        back={{ href: "/admin/news", label: "All articles" }}
        title={isNew ? "New article" : post!.title}
        badges={post ? <StatusBadge status={post.status} /> : undefined}
        description={
          isNew
            ? "Write a news article or update."
            : `Slug: ${post!.slug} · Updated ${formatDate(post!.updatedAt)}`
        }
      />

      <PostForm post={post} categoryOptions={categoryOptions} />
    </div>
  );
}
