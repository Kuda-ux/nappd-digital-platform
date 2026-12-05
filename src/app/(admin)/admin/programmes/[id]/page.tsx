import { getDb } from "@/db";
import { programmes, thematicAreas, projects, provinces, districts } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ProgrammeForm } from "./programme-form";
import {
  DetailHeader,
  Card,
  CardHeader,
  StatusBadge,
} from "@/components/admin/ui";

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
      <DetailHeader
        back={{ href: "/admin/programmes", label: "All programmes" }}
        title={isNew ? "New programme" : programme!.name}
        badges={
          programme ? (
            <>
              <StatusBadge status={programme.status} />
              <StatusBadge status={programme.publicationStatus} label={`pub: ${programme.publicationStatus}`} />
            </>
          ) : undefined
        }
        description={isNew ? "Define a programme and its publication status." : `Slug: ${programme!.slug}`}
      />

      <ProgrammeForm
        programme={programme}
        thematicOptions={thematicOptions}
        provinceOptions={provinceRows.map((p) => ({ id: p.id, name: p.name }))}
        districtOptions={districtRows.map((d) => ({ id: d.id, name: d.name, provinceId: d.provinceId }))}
      />

      {!isNew && (
        <Card>
          <CardHeader
            title={`Projects (${projectRows.length})`}
            description="Projects are managed under MEL — shown here for reference."
          />
          <ul className="divide-y divide-border/50 px-5">
            {projectRows.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-foreground">
                No projects linked to this programme.
              </li>
            )}
            {projectRows.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-3 text-sm">
                <span className="font-semibold">{p.name}</span>
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
