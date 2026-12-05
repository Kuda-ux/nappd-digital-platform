import Link from "next/link";
import { getDb } from "@/db";
import { enquiries } from "@/db/schema";
import { desc, eq, sql, type SQL } from "drizzle-orm";
import { formatDateTime, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  new: "bg-info/10 text-info",
  assigned: "bg-warning/10 text-warning",
  in_progress: "bg-accent/20 text-accent-foreground",
  resolved: "bg-success/10 text-success",
  closed: "bg-muted text-muted-foreground",
};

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

  const filters = ["new", "assigned", "in_progress", "resolved", "closed"];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Enquiry inbox</h1>
        <p className="mt-1 text-muted-foreground">
          Enquiries submitted through the public contact form. Internal notes are staff-only.
        </p>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link
          href="/admin/enquiries"
          className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !status ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
        >
          Open ({counts.filter((c) => c.status !== "closed").reduce((a, b) => a + Number(b.c), 0)})
        </Link>
        {filters.map((s) => {
          const c = counts.find((x) => x.status === s);
          return (
            <Link
              key={s}
              href={`/admin/enquiries?status=${s}`}
              className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold capitalize", status === s ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
            >
              {s.replace("_", " ")} ({c ? Number(c.c) : 0})
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3">
        {rows.length === 0 && (
          <div className="rounded-lg border border-border bg-card p-10 text-center text-muted-foreground">
            No enquiries in this view.
          </div>
        )}
        {rows.map((e) => (
          <Link
            key={e.id}
            href={`/admin/enquiries/${e.id}`}
            className="block rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/50"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-heading font-bold">{e.subject}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {e.name} · {e.email ?? e.phone ?? "no contact"} · {formatDateTime(e.createdAt)}
                </p>
                <p className="mt-2 line-clamp-2 text-sm text-foreground/80">{e.message}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLES[e.status] ?? "bg-muted")}>
                  {e.status.replace("_", " ")}
                </span>
                <span className="text-xs text-muted-foreground capitalize">{e.category}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
