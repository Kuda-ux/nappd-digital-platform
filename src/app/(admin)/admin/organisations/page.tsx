import Link from "next/link";
import { Building2 } from "lucide-react";
import { getDb } from "@/db";
import { memberOrganisations, provinces, districts, organisationRepresentatives } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatDate } from "@/lib/utils";
import {
  PageHeader,
  DataTable,
  Th,
  Td,
  Tr,
  StatusBadge,
  EmptyState,
} from "@/components/admin/ui";

export const dynamic = "force-dynamic";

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

  const countFor = (s: string) => Number(counts.find((x) => x.status === s)?.c ?? 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Member organisations"
        description={`${counts.reduce((a, b) => a + Number(b.c), 0)} organisation(s). Created automatically when an organisation membership application is approved.`}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {["active", "pending", "lapsed", "suspended", "withdrawn"].map((s) => (
          <div
            key={s}
            className="rounded-xl border border-border/70 bg-card px-4 py-3.5 text-center shadow-[0_1px_2px_rgba(16,43,70,0.05)]"
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              {s}
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-foreground">{countFor(s)}</p>
          </div>
        ))}
      </div>

      <DataTable
        minWidth="56rem"
        isEmpty={rows.length === 0}
        emptyColSpan={7}
        empty={
          <EmptyState
            icon={Building2}
            title="No organisations yet"
            description="Organisations appear here once their membership applications are approved."
          />
        }
        head={
          <>
            <Th>Organisation</Th>
            <Th>Type</Th>
            <Th>Location</Th>
            <Th>Contact</Th>
            <Th>Reps</Th>
            <Th>Joined</Th>
            <Th>Status</Th>
          </>
        }
      >
        {rows.map(({ org, province, district, reps }) => (
          <Tr key={org.id}>
            <Td>
              <Link href={`/admin/organisations/${org.id}`} className="font-semibold text-foreground hover:text-primary">
                {org.name}
              </Link>
              {org.shortName && <span className="block text-xs text-muted-foreground">{org.shortName}</span>}
            </Td>
            <Td className="capitalize text-muted-foreground">{org.organisationType ?? "—"}</Td>
            <Td className="text-muted-foreground">
              {[district?.name, province?.name].filter(Boolean).join(", ") || "—"}
            </Td>
            <Td className="text-muted-foreground">{org.email ?? org.phone ?? "—"}</Td>
            <Td>{Number(reps)}</Td>
            <Td className="text-muted-foreground">{org.joinedAt ? formatDate(org.joinedAt) : "—"}</Td>
            <Td>
              <StatusBadge status={org.status} />
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
