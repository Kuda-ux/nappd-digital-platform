"use client";

import { useState, useTransition } from "react";
import { updateSiteContent } from "./actions";
import { SITE_CONTENT_GROUPS } from "@/config/site-content";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/admin/ui";
import { CheckCircle2, Loader2 } from "lucide-react";

export function SiteContentEditor({
  values,
}: {
  values: Record<string, string>;
}) {
  const [pending, startTransition] = useTransition();
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    const entries: Record<string, string> = {};
    for (const g of SITE_CONTENT_GROUPS) {
      for (const f of g.fields) {
        const v = formData.get(f.key);
        entries[f.key] = typeof v === "string" ? v : "";
      }
    }
    const fd = new FormData();
    fd.set("entries", JSON.stringify(entries));
    startTransition(async () => {
      const res = await updateSiteContent(fd);
      if (res.ok) {
        setSavedAt(new Date());
        setError(null);
      } else {
        setError(res.error ?? "Could not save.");
      }
    });
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      {SITE_CONTENT_GROUPS.map((group) => (
        <Card key={group.title}>
          <CardHeader title={group.title} description={group.description} />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {group.fields.map((field) => (
              <label
                key={field.key}
                className={`block ${field.multiline ? "sm:col-span-2" : ""}`}
              >
                <span className="mb-1 block text-sm font-semibold text-foreground">
                  {field.label}
                </span>
                {field.multiline ? (
                  <textarea
                    name={field.key}
                    rows={field.key === "site.announcement" ? 2 : 3}
                    defaultValue={values[field.key] ?? ""}
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                ) : (
                  <input
                    name={field.key}
                    type="text"
                    defaultValue={values[field.key] ?? ""}
                    placeholder={field.placeholder}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                )}
                {field.hint && (
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {field.hint}
                  </span>
                )}
              </label>
            ))}
          </div>
        </Card>
      ))}

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : null}
          Save website content
        </Button>
        {savedAt && !pending && (
          <span className="flex items-center gap-1.5 text-sm font-semibold text-success">
            <CheckCircle2 className="h-4 w-4" /> Saved — live on the website now.
          </span>
        )}
        {error && <span className="text-sm font-semibold text-destructive">{error}</span>}
      </div>
    </form>
  );
}
