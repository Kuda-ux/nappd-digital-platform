import { getDb } from "@/db";
import { memberOrganisations, provinces, districts, organisationRepresentatives } from "@/db/schema";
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

export default async function OrganisationsPage() {
  const db = getDb();

  const rows = await db
    .select({
      org: memberOrganisations,
      province: provinces,
      district: districts,
      reps: sql<number>`(select count(*) from ${organisationRepresentatives} where ${organisationRepresentatives.organisationId} = ${memberOrganisations.id})`,
    })
    .from(memberOrganisations)
    .leftJoin(provinces, eq(memberOrganisations.provinceId, provinces.id))
    .leftJoin(districts, eq(memberOrganisations.districtId, districts.id))
    .orderBy(desc(memberOrganisations.createdAt))
    .limit(200);

  const counts = await db
    .select({ status: memberOrganisations.status, c: sql<number>`count(*)` })
    .from(memberOrganisations)
    .groupBy(memberOrganisations.status);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Member organisations</h1>
        <p className="mt-1 text-muted-foreground">
          {counts.reduce((a, b) => a + Number(b.c), 0)} organisation(s). Created automatically when an organisation membership application is approved.
        </p>
      </div>

      <dl className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {["active", "pending", "lapsed", "suspended", "withdrawn"].map((s) => (
          <div key={s} className="rounded-lg border border-border bg-card p-4 text-center">
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground capitalize">{s}</dt>
            <dd className="mt-1 font-heading text-2xl font-bold">{Number(counts.find((c) => c.status === s)?.c ?? 0)}</dd>
          </div>
        ))}
      </dl>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Organisation</th>
              <th className="px-4 py-3 text-left font-semibold">Type</th>
              <th className="px-4 py-3 text-left font-semibold">Location</th>
              <th className="px-4 py-3 text-left font-semibold">Contact</th>
              <th className="px-4 py-3 text-left font-semibold">Reps</th>
              <th className="px-4 py-3 text-left font-semibold">Joined</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">No organisations yet.</td></tr>
            )}
            {rows.map(({ org, province, district, reps }) => (
              <tr key={org.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3">
                  <span className="font-semibold">{org.name}</span>
                  {org.shortName && <span className="block text-xs text-muted-foreground">{org.shortName}</span>}
                </td>
                <td className="px-4 py-3 text-muted-foreground capitalize">{org.organisationType ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{[district?.name, province?.name].filter(Boolean).join(", ") || "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{org.email ?? org.phone ?? "—"}</td>
                <td className="px-4 py-3">{Number(reps)}</td>
                <td className="px-4 py-3 text-muted-foreground">{org.joinedAt ? formatDate(org.joinedAt) : "—"}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLES[org.status] ?? "bg-muted")}>
                    {org.status}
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
