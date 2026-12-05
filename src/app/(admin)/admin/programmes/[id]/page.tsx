import { getDb } from "@/db";
import { programmes, thematicAreas, projects, provinces, districts } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { cn } from "@/lib/utils";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProgrammeForm } from "./programme-form";

export const dynamic = "force-dynamic";

export default async function ProgrammeFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const isNew = id === "new";

  let programme: typeof programmes.$inferSelect | null = null;
  let projectRows: (typeof projects.$inferSelect)[] = [];
  let thematicOptions: { id: string; name: string }[] = [];

  thematicOptions = await db.select({ id: thematicAreas.id, name: thematicAreas.name }).from(thematicAreas).where(eq(thematicAreas.isActive, true));

  if (!isNew) {
    const rows = await db.select().from(programmes).where(eq(programmes.id, id)).limit(1);
    programme = rows[0] ?? null;
    if (!programme) notFound();
    projectRows = await db.select().from(projects).where(eq(projects.programmeId, programme.id)).orderBy(desc(projects.createdAt));
  }

  const provinceRows = await db.select().from(provinces);
  const districtRows = await db.select().from(districts);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link href="/admin/programmes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All programmes
        </Link>
        <h1 className="mt-3 font-heading text-3xl font-bold">{isNew ? "New programme" : programme!.name}</h1>
        <p className="mt-1 text-muted-foreground">
          {isNew ? "Define a programme and its publication status." : `Slug: ${programme!.slug}`}
        </p>
      </div>

      <ProgrammeForm
        programme={programme}
        thematicOptions={thematicOptions}
        provinceOptions={provinceRows.map((p) => ({ id: p.id, name: p.name }))}
        districtOptions={districtRows.map((d) => ({ id: d.id, name: d.name, provinceId: d.provinceId }))}
      />

      {!isNew && (
        <section className="rounded-lg border border-border bg-card p-6">
          <h2 className="font-heading text-xl font-bold">Projects ({projectRows.length})</h2>
          <p className="mt-1 text-xs text-muted-foreground">Projects are managed under MEL — shown here for reference.</p>
          <ul className="mt-4 space-y-2">
            {projectRows.length === 0 && <li className="text-sm text-muted-foreground">No projects linked to this programme.</li>}
            {projectRows.map((p) => (
              <li key={p.id} className="flex items-center justify-between rounded-md border border-border px-4 py-3 text-sm">
                <span className="font-semibold">{p.name}</span>
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", p.status === "active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground")}>
                  {p.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
