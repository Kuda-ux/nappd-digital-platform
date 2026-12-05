"use client";

import { useState, useTransition } from "react";
import { saveResource } from "../actions";
import { Field, Input, Textarea, Select } from "@/components/ui/field";
import type { resources } from "@/db/schema";

type Resource = typeof resources.$inferSelect;

export function ResourceForm({
  resource,
  categoryOptions,
}: {
  resource: Resource | null;
  categoryOptions: { id: string; name: string }[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await saveResource(fd);
      if (res && !res.ok) setError(res.error ?? "Save failed.");
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {resource && <input type="hidden" name="id" value={resource.id} />}

      <section className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-6">
        <h2 className="font-heading text-lg font-bold">Details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="title" required>
            <Input id="title" name="title" required defaultValue={resource?.title ?? ""} />
          </Field>
          <Field label="Slug" htmlFor="slug" hint="Leave blank to generate from the title.">
            <Input id="slug" name="slug" defaultValue={resource?.slug ?? ""} />
          </Field>
          <Field label="Publisher" htmlFor="publisher">
            <Input id="publisher" name="publisher" defaultValue={resource?.publisher ?? ""} />
          </Field>
          <Field label="Author" htmlFor="author">
            <Input id="author" name="author" defaultValue={resource?.author ?? ""} />
          </Field>
          <Field label="Category" htmlFor="categoryId">
            <Select id="categoryId" name="categoryId" defaultValue={resource?.categoryId ?? ""}>
              <option value="">— Uncategorised —</option>
              {categoryOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Format" htmlFor="format" required>
            <Select id="format" name="format" defaultValue={resource?.format ?? "document"}>
              <option value="document">Document</option>
              <option value="pdf">PDF</option>
              <option value="html">Web page</option>
              <option value="audio">Audio</option>
              <option value="video">Video</option>
              <option value="external_link">External link</option>
            </Select>
          </Field>
          <Field label="Access level" htmlFor="accessLevel" required hint="Members-only and staff resources require sign-in.">
            <Select id="accessLevel" name="accessLevel" defaultValue={resource?.accessLevel ?? "public"}>
              <option value="public">Public</option>
              <option value="members">Members only</option>
              <option value="staff">Staff only</option>
              <option value="restricted">Restricted</option>
            </Select>
          </Field>
          <Field label="Licence" htmlFor="licence">
            <Input id="licence" name="licence" defaultValue={resource?.licence ?? ""} placeholder="e.g. CC BY 4.0" />
          </Field>
          <Field label="Publication status" htmlFor="status" required>
            <Select id="status" name="status" defaultValue={resource?.status ?? "draft"}>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </Select>
          </Field>
          <Field label="External URL" htmlFor="externalUrl" hint="Required for external links; otherwise the file is managed via the media library.">
            <Input id="externalUrl" name="externalUrl" type="url" defaultValue={resource?.externalUrl ?? ""} />
          </Field>
          <Field label="Tags" htmlFor="tags" hint="Comma-separated.">
            <Input id="tags" name="tags" defaultValue={(resource?.tags ?? []).join(", ")} />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
            <input type="checkbox" name="featured" defaultChecked={resource?.featured ?? false} className="h-4 w-4 accent-primary" />
            Featured resource
          </label>
          <div className="sm:col-span-2">
            <Field label="Description" htmlFor="description">
              <Textarea id="description" name="description" rows={5} defaultValue={resource?.description ?? ""} />
            </Field>
          </div>
        </div>
      </section>

      {error && <p className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        {pending ? "Saving…" : resource ? "Save changes" : "Create resource"}
      </button>
    </form>
  );
}
