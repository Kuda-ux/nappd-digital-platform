"use client";

import { useState, useTransition } from "react";
import { savePost } from "../actions";
import { Field, Input, Textarea, Select } from "@/components/ui/field";
import type { posts } from "@/db/schema";

type Post = typeof posts.$inferSelect;

export function PostForm({
  post,
  categoryOptions,
}: {
  post: Post | null;
  categoryOptions: { id: string; name: string }[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await savePost(fd);
      if (res && !res.ok) setError(res.error ?? "Save failed.");
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {post && <input type="hidden" name="id" value={post.id} />}

      <section className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-6">
        <h2 className="font-heading text-lg font-bold">Article</h2>
        <div className="mt-4 grid gap-4">
          <Field label="Title" htmlFor="title" required>
            <Input id="title" name="title" required defaultValue={post?.title ?? ""} />
          </Field>
          <Field label="Slug" htmlFor="slug" hint="Leave blank to generate from the title.">
            <Input id="slug" name="slug" defaultValue={post?.slug ?? ""} />
          </Field>
          <Field label="Excerpt" htmlFor="excerpt" hint="Short summary shown in listings.">
            <Textarea id="excerpt" name="excerpt" rows={2} defaultValue={post?.excerpt ?? ""} />
          </Field>
          <Field label="Body" htmlFor="body" hint="Plain text or simple HTML.">
            <Textarea id="body" name="body" rows={14} defaultValue={post?.body ?? ""} />
          </Field>
        </div>
      </section>

      <section className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-6">
        <h2 className="font-heading text-lg font-bold">Publishing</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Category" htmlFor="categoryId">
            <Select id="categoryId" name="categoryId" defaultValue={post?.categoryId ?? ""}>
              <option value="">— Uncategorised —</option>
              {categoryOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Author name" htmlFor="authorName">
            <Input id="authorName" name="authorName" defaultValue={post?.authorName ?? ""} />
          </Field>
          <Field label="Status" htmlFor="status" required>
            <Select id="status" name="status" defaultValue={post?.status ?? "draft"}>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </Select>
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
            <input type="checkbox" name="isFeatured" defaultChecked={post?.isFeatured ?? false} className="h-4 w-4 accent-primary" />
            Featured article
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-6">
        <h2 className="font-heading text-lg font-bold">SEO</h2>
        <div className="mt-4 grid gap-4">
          <Field label="SEO title" htmlFor="seoTitle">
            <Input id="seoTitle" name="seoTitle" defaultValue={post?.seoTitle ?? ""} />
          </Field>
          <Field label="SEO description" htmlFor="seoDescription">
            <Textarea id="seoDescription" name="seoDescription" rows={2} defaultValue={post?.seoDescription ?? ""} />
          </Field>
        </div>
      </section>

      {error && <p className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        {pending ? "Saving…" : post ? "Save changes" : "Create article"}
      </button>
    </form>
  );
}
