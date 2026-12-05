"use client";

import { useState, useTransition } from "react";
import { saveProgramme } from "../actions";
import { Field, Input, Textarea, Select } from "@/components/ui/field";
import type { programmes } from "@/db/schema";

type Programme = typeof programmes.$inferSelect;

export function ProgrammeForm({
  programme,
  thematicOptions,
  provinceOptions,
  districtOptions,
}: {
  programme: Programme | null;
  thematicOptions: { id: string; name: string }[];
  provinceOptions: { id: string; name: string }[];
  districtOptions: { id: string; name: string; provinceId: string | null }[];
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await saveProgramme(fd);
      if (res && !res.ok) setError(res.error ?? "Save failed.");
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {programme && <input type="hidden" name="id" value={programme.id} />}

      <section className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-6">
        <h2 className="font-heading text-lg font-bold">Programme details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="name" required>
            <Input id="name" name="name" required defaultValue={programme?.name ?? ""} />
          </Field>
          <Field label="Slug" htmlFor="slug" hint="Leave blank to generate from the name.">
            <Input id="slug" name="slug" defaultValue={programme?.slug ?? ""} />
          </Field>
          <Field label="Thematic area" htmlFor="thematicAreaId">
            <Select id="thematicAreaId" name="thematicAreaId" defaultValue={programme?.thematicAreaId ?? ""}>
              <option value="">— None —</option>
              {thematicOptions.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <Field label="Status" htmlFor="status" required>
            <Select id="status" name="status" defaultValue={programme?.status ?? "planned"}>
              <option value="planned">Planned</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="suspended">Suspended</option>
            </Select>
          </Field>
          <Field label="Start date" htmlFor="startDate">
            <Input id="startDate" name="startDate" type="date" defaultValue={programme?.startDate ?? ""} />
          </Field>
          <Field label="End date" htmlFor="endDate">
            <Input id="endDate" name="endDate" type="date" defaultValue={programme?.endDate ?? ""} />
          </Field>
          <Field label="Publication status" htmlFor="publicationStatus" required>
            <Select id="publicationStatus" name="publicationStatus" defaultValue={programme?.publicationStatus ?? "draft"}>
              <option value="draft">Draft (hidden)</option>
              <option value="published">Published (public)</option>
              <option value="archived">Archived</option>
            </Select>
          </Field>
          <Field label="Province" htmlFor="provinceId">
            <Select id="provinceId" name="provinceId" defaultValue={programme?.provinceId ?? ""}>
              <option value="">— None —</option>
              {provinceOptions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
          <Field label="District" htmlFor="districtId">
            <Select id="districtId" name="districtId" defaultValue={programme?.districtId ?? ""}>
              <option value="">— None —</option>
              {districtOptions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description" htmlFor="description">
              <Textarea id="description" name="description" rows={5} defaultValue={programme?.description ?? ""} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Objectives" htmlFor="objectives" hint="One objective per line.">
              <Textarea id="objectives" name="objectives" rows={4} defaultValue={(programme?.objectives ?? []).join("\n")} />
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
        {pending ? "Saving…" : programme ? "Save changes" : "Create programme"}
      </button>
    </form>
  );
}
