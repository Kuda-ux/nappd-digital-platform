import { getDb } from "@/db";
import { auditLogs, user } from "@/db/schema";
import { desc, eq, sql, type SQL } from "drizzle-orm";
import { formatDateTime } from "@/lib/utils";
import { ScrollText } from "lucide-react";
import {
  PageHeader,
  FilterTabs,
  DataTable,
  Th,
  Td,
  Tr,
  EmptyState,
} from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  const { action } = await searchParams;
  const db = getDb();

  const where: SQL | undefined = action ? eq(auditLogs.action, action as never) : undefined;

  const rows = await db
    .select({ log: auditLogs, actorName: user.name })
    .from(auditLogs)
    .leftJoin(user, eq(auditLogs.actorUserId, user.id))
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(200);

  const actions = await db
    .select({ action: auditLogs.action, c: sql<number>`count(*)` })
    .from(auditLogs)
    .groupBy(auditLogs.action)
    .orderBy(desc(sql`count(*)`));

  const tabs = [
    { value: "", label: "All actions" },
    ...actions.slice(0, 12).map((a) => ({
      value: a.action,
      label: a.action,
      count: Number(a.c),
    })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        description={`Immutable record of security-relevant and administrative actions. ${rows.length} entries shown.`}
      />

      <FilterTabs basePath="/admin/audit" param="action" tabs={tabs} active={action} />

      <DataTable
        minWidth="52rem"
        isEmpty={rows.length === 0}
        emptyColSpan={5}
        empty={
          <EmptyState
            icon={ScrollText}
            title="No audit entries yet"
            description="Administrative actions will be recorded here automatically."
          />
        }
        head={
          <>
            <Th>When</Th>
            <Th>Actor</Th>
            <Th>Action</Th>
            <Th>Resource</Th>
            <Th>Details</Th>
          </>
        }
      >
        {rows.map(({ log, actorName }) => (
          <Tr key={log.id}>
            <Td className="whitespace-nowrap text-muted-foreground">{formatDateTime(log.createdAt)}</Td>
            <Td>
              <span className="font-semibold">{actorName ?? log.actorEmail ?? "System"}</span>
            </Td>
            <Td>
              <code className="rounded-md bg-muted px-1.5 py-0.5 text-xs">{log.action}</code>
            </Td>
            <Td className="text-muted-foreground">
              {log.resourceType ? `${log.resourceType}${log.resourceId ? ` · ${log.resourceId.slice(0, 8)}` : ""}` : "—"}
            </Td>
            <Td className="max-w-64 truncate text-muted-foreground" >
              <span title={log.metadata ? JSON.stringify(log.metadata) : ""}>
                {log.metadata ? JSON.stringify(log.metadata) : "—"}
              </span>
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
