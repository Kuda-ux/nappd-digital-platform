import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getDb } from "@/db";
import { resources, resourceCategories } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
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
import { deleteResource } from "./actions";

export const dynamic = "force-dynamic";

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();

  const rows = await db
    .select({ resource: resources, category: resourceCategories })
    .from(resources)
    .leftJoin(resourceCategories, eq(resources.categoryId, resourceCategories.id))
    .where(status ? eq(resources.status, status as never) : undefined)
    .orderBy(desc(resources.createdAt))
    .limit(200);

  const counts = await db
    .select({ status: resources.status, c: sql<number>`count(*)` })
    .from(resources)
    .groupBy(resources.status);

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
        title="Resource library"
        description={`${rows.length} resource(s). Access level controls who can view each item.`}
        actions={
          <ButtonLink href="/admin/resources/new" size="sm">
            New resource
          </ButtonLink>
        }
      />

      <FilterTabs basePath="/admin/resources" tabs={tabs} active={status} />

      <DataTable
        minWidth="56rem"
        isEmpty={rows.length === 0}
        emptyColSpan={7}
        empty={
          <EmptyState
            icon={BookOpen}
            title="No resources yet"
            description="Upload or link resources to build the member library."
            action={
              <ButtonLink href="/admin/resources/new" size="sm">
                New resource
              </ButtonLink>
            }
          />
        }
        head={
          <>
            <Th>Resource</Th>
            <Th>Category</Th>
            <Th>Format</Th>
            <Th>Access</Th>
            <Th>Downloads</Th>
            <Th>Status</Th>
            <Th className="text-right">Actions</Th>
          </>
        }
      >
        {rows.map(({ resource, category }) => (
          <Tr key={resource.id}>
            <Td>
              <span className="font-semibold text-foreground">{resource.title}</span>
              {resource.featured && (
                <span className="ml-2 rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0077a8]">
                  Featured
                </span>
              )}
              <span className="block text-xs text-muted-foreground">
                {resource.publisher ?? resource.author ?? ""}
              </span>
            </Td>
            <Td className="text-muted-foreground">{category?.name ?? "—"}</Td>
            <Td className="uppercase text-muted-foreground">{resource.format}</Td>
            <Td>
              <StatusBadge status={resource.accessLevel} label={resource.accessLevel} tone={
                resource.accessLevel === "public" ? "success"
                : resource.accessLevel === "members" ? "info"
                : resource.accessLevel === "staff" ? "warning"
                : "destructive"
              } />
            </Td>
            <Td className="font-semibold">{resource.downloadCount}</Td>
            <Td>
              <StatusBadge status={resource.status} />
            </Td>
            <Td className="text-right">
              <span className="inline-flex items-center justify-end gap-2">
                <Link
                  href={`/admin/resources/${resource.id}`}
                  className="text-[13px] font-semibold text-primary hover:underline"
                >
                  Edit
                </Link>
                <DeleteButton action={deleteResource} id={resource.id} label="resource" />
              </span>
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
