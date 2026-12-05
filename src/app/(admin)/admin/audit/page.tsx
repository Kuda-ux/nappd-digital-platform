import { getDb } from "@/db";
import { auditLogs, user } from "@/db/schema";
import { desc, eq, sql, type SQL } from "drizzle-orm";
import { formatDateTime, cn } from "@/lib/utils";
import Link from "next/link";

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Audit log</h1>
        <p className="mt-1 text-muted-foreground">
          Immutable record of security-relevant and administrative actions. {rows.length} entries shown.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/audit"
          className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !action ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
        >
          All
        </Link>
        {actions.slice(0, 12).map((a) => (
          <Link
            key={a.action}
            href={`/admin/audit?action=${a.action}`}
            className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", action === a.action ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
          >
            {a.action} ({Number(a.c)})
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">When</th>
              <th className="px-4 py-3 text-left font-semibold">Actor</th>
              <th className="px-4 py-3 text-left font-semibold">Action</th>
              <th className="px-4 py-3 text-left font-semibold">Resource</th>
              <th className="px-4 py-3 text-left font-semibold">Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No audit entries yet.</td></tr>
            )}
            {rows.map(({ log, actorName }) => (
              <tr key={log.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDateTime(log.createdAt)}</td>
                <td className="px-4 py-3">
                  <span className="font-semibold">{actorName ?? log.actorEmail ?? "System"}</span>
                </td>
                <td className="px-4 py-3">
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{log.action}</code>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {log.resourceType ? `${log.resourceType}${log.resourceId ? ` · ${log.resourceId.slice(0, 8)}` : ""}` : "—"}
                </td>
                <td className="px-4 py-3 max-w-64 truncate text-muted-foreground" title={log.metadata ? JSON.stringify(log.metadata) : ""}>
                  {log.metadata ? JSON.stringify(log.metadata) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
