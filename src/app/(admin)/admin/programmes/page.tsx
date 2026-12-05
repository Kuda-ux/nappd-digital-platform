import Link from "next/link";
import { getDb } from "@/db";
import { programmes, thematicAreas, projects } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatDate, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  planned: "bg-muted text-muted-foreground",
  active: "bg-success/10 text-success",
  completed: "bg-info/10 text-info",
  suspended: "bg-destructive/10 text-destructive",
};

const PUB_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  published: "bg-primary/10 text-primary",
  archived: "bg-muted text-muted-foreground",
};

export default async function ProgrammesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();

  const rows = await db
    .select({
      programme: programmes,
      thematic: thematicAreas,
      projectCount: sql<number>`(select count(*) from ${projects} where ${projects.programmeId} = ${programmes.id})`,
    })
    .from(programmes)
    .leftJoin(thematicAreas, eq(programmes.thematicAreaId, thematicAreas.id))
    .where(status ? eq(programmes.status, status as never) : undefined)
    .orderBy(desc(programmes.createdAt))
    .limit(200);

  const counts = await db
    .select({ status: programmes.status, c: sql<number>`count(*)` })
    .from(programmes)
    .groupBy(programmes.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold">Programmes</h1>
          <p className="mt-1 text-muted-foreground">
            {rows.length} programme(s). Published programmes appear on the public site.
          </p>
        </div>
        <Link
          href="/admin/programmes/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90"
        >
          New programme
        </Link>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link
          href="/admin/programmes"
          className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !status ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
        >
          All ({counts.reduce((a, b) => a + Number(b.c), 0)})
        </Link>
        {["planned", "active", "completed", "suspended"].map((s) => {
          const c = counts.find((x) => x.status === s);
          return (
            <Link
              key={s}
              href={`/admin/programmes?status=${s}`}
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
              <th className="px-4 py-3 text-left font-semibold">Programme</th>
              <th className="px-4 py-3 text-left font-semibold">Thematic area</th>
              <th className="px-4 py-3 text-left font-semibold">Timeline</th>
              <th className="px-4 py-3 text-left font-semibold">Projects</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3 text-left font-semibold">Publication</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">No programmes yet.</td></tr>
            )}
            {rows.map(({ programme, thematic, projectCount }) => (
              <tr key={programme.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3">
                  <span className="font-semibold">{programme.name}</span>
                  <span className="block font-mono text-xs text-muted-foreground">{programme.slug}</span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{thematic?.name ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {programme.startDate ? formatDate(programme.startDate) : "—"}
                  {programme.endDate ? ` – ${formatDate(programme.endDate)}` : ""}
                </td>
                <td className="px-4 py-3">{Number(projectCount)}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLES[programme.status] ?? "bg-muted")}>
                    {programme.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", PUB_STYLES[programme.publicationStatus] ?? "bg-muted")}>
                    {programme.publicationStatus}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/programmes/${programme.id}`} className="text-sm font-semibold text-primary hover:underline">Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
