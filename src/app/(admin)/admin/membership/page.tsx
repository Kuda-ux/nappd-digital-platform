import Link from "next/link";
import { getDb } from "@/db";
import {
  members,
  membershipCategories,
  memberOrganisations,
  provinces,
  districts,
} from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatDate, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  active: "bg-success/10 text-success",
  pending: "bg-warning/10 text-warning",
  lapsed: "bg-muted text-muted-foreground",
  suspended: "bg-destructive/10 text-destructive",
  withdrawn: "bg-muted text-muted-foreground",
};

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();

  const rows = await db
    .select({
      member: members,
      category: membershipCategories,
      org: memberOrganisations,
      province: provinces,
      district: districts,
    })
    .from(members)
    .leftJoin(membershipCategories, eq(members.categoryId, membershipCategories.id))
    .leftJoin(memberOrganisations, eq(members.organisationId, memberOrganisations.id))
    .leftJoin(provinces, eq(members.provinceId, provinces.id))
    .leftJoin(districts, eq(members.districtId, districts.id))
    .where(status ? eq(members.status, status as never) : undefined)
    .orderBy(desc(members.createdAt))
    .limit(200);

  const counts = await db
    .select({ status: members.status, c: sql<number>`count(*)` })
    .from(members)
    .groupBy(members.status);

  const filters = ["active", "pending", "lapsed", "suspended", "withdrawn"];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold">Members</h1>
          <p className="mt-1 text-muted-foreground">
            {counts.reduce((a, b) => a + Number(b.c), 0)} membership record(s). New members are created when applications are approved.
          </p>
        </div>
        <Link
          href="/admin/membership/applications"
          className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90"
        >
          Review applications
        </Link>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link
          href="/admin/membership"
          className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !status ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
        >
          All ({counts.reduce((a, b) => a + Number(b.c), 0)})
        </Link>
        {filters.map((s) => {
          const c = counts.find((x) => x.status === s);
          return (
            <Link
              key={s}
              href={`/admin/membership?status=${s}`}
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
              <th className="px-4 py-3 text-left font-semibold">Member no.</th>
              <th className="px-4 py-3 text-left font-semibold">Name</th>
              <th className="px-4 py-3 text-left font-semibold">Category</th>
              <th className="px-4 py-3 text-left font-semibold">Organisation</th>
              <th className="px-4 py-3 text-left font-semibold">Location</th>
              <th className="px-4 py-3 text-left font-semibold">Joined</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">No members found.</td></tr>
            )}
            {rows.map(({ member, category, org, province, district }) => (
              <tr key={member.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-mono text-xs font-bold">{member.memberNumber}</td>
                <td className="px-4 py-3">
                  <span className="font-semibold">
                    {member.organisationId ? org?.name ?? "—" : `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim() || member.email}
                  </span>
                  <span className="block text-xs text-muted-foreground">{member.email}</span>
                </td>
                <td className="px-4 py-3">{category?.name ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{org?.name ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{[district?.name, province?.name].filter(Boolean).join(", ") || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{member.joinedAt ? formatDate(member.joinedAt) : "—"}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLES[member.status] ?? "bg-muted")}>
                    {member.status}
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
