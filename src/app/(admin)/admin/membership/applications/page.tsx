import Link from "next/link";
import { getDb } from "@/db";
import {
  membershipApplications,
  membershipCategories,
  provinces,
  districts,
} from "@/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  submitted: "bg-info/10 text-info",
  under_review: "bg-warning/10 text-warning",
  info_requested: "bg-accent/20 text-accent-foreground",
  approved: "bg-success/10 text-success",
  declined: "bg-destructive/10 text-destructive",
  withdrawn: "bg-muted text-muted-foreground",
};

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();

  const conditions = status ? [eq(membershipApplications.status, status as never)] : [];
  const rows = await db
    .select({
      app: membershipApplications,
      category: membershipCategories,
      province: provinces,
      district: districts,
    })
    .from(membershipApplications)
    .leftJoin(membershipCategories, eq(membershipApplications.categoryId, membershipCategories.id))
    .leftJoin(provinces, eq(membershipApplications.provinceId, provinces.id))
    .leftJoin(districts, eq(membershipApplications.districtId, districts.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(membershipApplications.createdAt))
    .limit(100);

  const counts = await db
    .select({ status: membershipApplications.status, c: sql<number>`count(*)` })
    .from(membershipApplications)
    .groupBy(membershipApplications.status);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Membership Applications</h1>
        <p className="mt-1 text-muted-foreground">
          Review and decide on membership applications. Decisions are recorded in the audit log.
        </p>
      </div>

      {/* Status filter tabs */}
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link
          href="/admin/membership/applications"
          className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !status ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
        >
          All ({counts.reduce((a, b) => a + Number(b.c), 0)})
        </Link>
        {["submitted", "under_review", "info_requested", "approved", "declined"].map((s) => {
          const c = counts.find((x) => x.status === s);
          return (
            <Link
              key={s}
              href={`/admin/membership/applications?status=${s}`}
              className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold capitalize", status === s ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
            >
              {s.replace("_", " ")} ({c ? Number(c.c) : 0})
            </Link>
          );
        })}
      </nav>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Reference</th>
              <th className="px-4 py-3 text-left font-semibold">Applicant</th>
              <th className="px-4 py-3 text-left font-semibold">Category</th>
              <th className="px-4 py-3 text-left font-semibold">Location</th>
              <th className="px-4 py-3 text-left font-semibold">Submitted</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No applications in this view.</td></tr>
            )}
            {rows.map(({ app, category, province, district }) => (
              <tr key={app.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-mono text-xs">
                  <Link href={`/admin/membership/applications/${app.id}`} className="font-bold text-primary hover:underline">
                    {app.reference}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <span className="font-semibold">
                    {app.applicantType === "organisation" ? app.organisationName : `${app.firstName ?? ""} ${app.lastName ?? ""}`.trim() || "—"}
                  </span>
                  <span className="block text-xs text-muted-foreground">{app.email}</span>
                </td>
                <td className="px-4 py-3">{category?.name ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{[district?.name, province?.name].filter(Boolean).join(", ") || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{app.submittedAt ? formatDate(app.submittedAt) : "—"}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLES[app.status] ?? "bg-muted")}>
                    {app.status.replace("_", " ")}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
