import Link from "next/link";
import { Mail } from "lucide-react";
import { getDb } from "@/db";
import { enquiries } from "@/db/schema";
import { desc, eq, sql, type SQL } from "drizzle-orm";
import { formatDateTime } from "@/lib/utils";
import {
  PageHeader,
  FilterTabs,
  Card,
  StatusBadge,
  EmptyState,
} from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function EnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();

  const where: SQL | undefined = status
    ? eq(enquiries.status, status)
    : sql`${enquiries.status} <> 'closed'`;

  const rows = await db
    .select()
    .from(enquiries)
    .where(where)
    .orderBy(desc(enquiries.createdAt))
    .limit(100);

  const counts = await db
    .select({ status: enquiries.status, c: sql<number>`count(*)` })
    .from(enquiries)
    .groupBy(enquiries.status);

  const countFor = (s: string) => Number(counts.find((x) => x.status === s)?.c ?? 0);
  const openCount = counts.filter((c) => c.status !== "closed").reduce((a, b) => a + Number(b.c), 0);

  const tabs = [
    { value: "", label: "Open", count: openCount },
    { value: "new", label: "New", count: countFor("new") },
    { value: "assigned", label: "Assigned", count: countFor("assigned") },
    { value: "in_progress", label: "In progress", count: countFor("in_progress") },
    { value: "resolved", label: "Resolved", count: countFor("resolved") },
    { value: "closed", label: "Closed", count: countFor("closed") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enquiry inbox"
        description="Enquiries submitted through the public contact form. Internal notes are staff-only."
      />

      <FilterTabs basePath="/admin/enquiries" tabs={tabs} active={status} />

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={Mail}
            title="No enquiries in this view"
            description="New contact-form submissions will appear here."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((e) => (
            <Link key={e.id} href={`/admin/enquiries/${e.id}`} className="block">
              <Card className="p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-heading font-bold text-foreground">{e.subject}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {e.name} · {e.email ?? e.phone ?? "no contact"} · {formatDateTime(e.createdAt)}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{e.message}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <StatusBadge status={e.status} />
                    <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground capitalize">
                      {e.category}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
