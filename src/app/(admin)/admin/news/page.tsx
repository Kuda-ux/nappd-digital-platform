import Link from "next/link";
import { Newspaper } from "lucide-react";
import { getDb } from "@/db";
import { posts, postCategories } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatDate } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/button";
import {
  PageHeader,
  FilterTabs,
  DataTable,
  Th,
  Td,
  Tr,
  StatusBadge,
  EmptyState,
} from "@/components/admin/ui";
import { DeleteButton } from "@/components/admin/delete-button";
import { deletePost } from "./actions";

export const dynamic = "force-dynamic";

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

  const countFor = (s: string) => Number(counts.find((x) => x.status === s)?.c ?? 0);

  const tabs = [
    { value: "", label: "All", count: counts.reduce((a, b) => a + Number(b.c), 0) },
    { value: "draft", label: "Draft", count: countFor("draft") },
    { value: "scheduled", label: "Scheduled", count: countFor("scheduled") },
    { value: "published", label: "Published", count: countFor("published") },
    { value: "archived", label: "Archived", count: countFor("archived") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="News & articles"
        description={`${rows.length} article(s). Published posts appear on the public news page.`}
        actions={
          <ButtonLink href="/admin/news/new" size="sm">
            New article
          </ButtonLink>
        }
      />

      <FilterTabs basePath="/admin/news" tabs={tabs} active={status} />

      <DataTable
        minWidth="52rem"
        isEmpty={rows.length === 0}
        emptyColSpan={6}
        empty={
          <EmptyState
            icon={Newspaper}
            title="No articles yet"
            description="Publish news and stories to keep the public site current."
            action={
              <ButtonLink href="/admin/news/new" size="sm">
                New article
              </ButtonLink>
            }
          />
        }
        head={
          <>
            <Th>Title</Th>
            <Th>Category</Th>
            <Th>Author</Th>
            <Th>Published</Th>
            <Th>Status</Th>
            <Th className="text-right">Actions</Th>
          </>
        }
      >
        {rows.map(({ post, category }) => (
          <Tr key={post.id}>
            <Td>
              <span className="font-semibold text-foreground">{post.title}</span>
              {post.isFeatured && (
                <span className="ml-2 rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0077a8]">
                  Featured
                </span>
              )}
              <span className="block font-mono text-[11px] text-muted-foreground">{post.slug}</span>
            </Td>
            <Td className="text-muted-foreground">{category?.name ?? "—"}</Td>
            <Td className="text-muted-foreground">{post.authorName ?? "—"}</Td>
            <Td className="text-muted-foreground">{post.publishedAt ? formatDate(post.publishedAt) : "—"}</Td>
            <Td>
              <StatusBadge status={post.status} />
            </Td>
            <Td className="text-right">
              <span className="inline-flex items-center justify-end gap-2">
                <Link
                  href={`/admin/news/${post.id}`}
                  className="text-[13px] font-semibold text-primary hover:underline"
                >
                  Edit
                </Link>
                <DeleteButton action={deletePost} id={post.id} label="article" />
              </span>
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
