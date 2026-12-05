import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { getDb } from "@/db";
import { programmes, thematicAreas, projects } from "@/db/schema";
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
import { deleteProgramme } from "./actions";

export const dynamic = "force-dynamic";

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

  const countFor = (s: string) => Number(counts.find((x) => x.status === s)?.c ?? 0);

  const tabs = [
    { value: "", label: "All", count: counts.reduce((a, b) => a + Number(b.c), 0) },
    { value: "planned", label: "Planned", count: countFor("planned") },
    { value: "active", label: "Active", count: countFor("active") },
    { value: "completed", label: "Completed", count: countFor("completed") },
    { value: "suspended", label: "Suspended", count: countFor("suspended") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Programmes"
        description={`${rows.length} programme(s). Published programmes appear on the public site.`}
        actions={
          <ButtonLink href="/admin/programmes/new" size="sm">
            New programme
          </ButtonLink>
        }
      />

      <FilterTabs basePath="/admin/programmes" tabs={tabs} active={status} />

      <DataTable
        minWidth="60rem"
        isEmpty={rows.length === 0}
        emptyColSpan={7}
        empty={
          <EmptyState
            icon={FolderKanban}
            title="No programmes yet"
            description="Create a programme to start tracking projects and activities."
            action={
              <ButtonLink href="/admin/programmes/new" size="sm">
                New programme
              </ButtonLink>
            }
          />
        }
        head={
          <>
            <Th>Programme</Th>
            <Th>Thematic area</Th>
            <Th>Timeline</Th>
            <Th>Projects</Th>
            <Th>Status</Th>
            <Th>Publication</Th>
            <Th className="text-right">Actions</Th>
          </>
        }
      >
        {rows.map(({ programme, thematic, projectCount }) => (
          <Tr key={programme.id}>
            <Td>
              <span className="font-semibold text-foreground">{programme.name}</span>
              <span className="block font-mono text-[11px] text-muted-foreground">{programme.slug}</span>
            </Td>
            <Td className="text-muted-foreground">{thematic?.name ?? "—"}</Td>
            <Td className="text-muted-foreground">
              {programme.startDate ? formatDate(programme.startDate) : "—"}
              {programme.endDate ? ` – ${formatDate(programme.endDate)}` : ""}
            </Td>
            <Td className="font-semibold">{Number(projectCount)}</Td>
            <Td>
              <StatusBadge status={programme.status} />
            </Td>
            <Td>
              <StatusBadge status={programme.publicationStatus} />
            </Td>
            <Td className="text-right">
              <span className="inline-flex items-center justify-end gap-2">
                <Link
                  href={`/admin/programmes/${programme.id}`}
                  className="text-[13px] font-semibold text-primary hover:underline"
                >
                  Edit
                </Link>
                <DeleteButton action={deleteProgramme} id={programme.id} label="programme" />
              </span>
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
