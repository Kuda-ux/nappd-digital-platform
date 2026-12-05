import { Users } from "lucide-react";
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

export const dynamic = "force-dynamic";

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

  const countFor = (s: string) => Number(counts.find((x) => x.status === s)?.c ?? 0);
  const total = counts.reduce((a, b) => a + Number(b.c), 0);

  const tabs = [
    { value: "", label: "All", count: total },
    { value: "active", label: "Active", count: countFor("active") },
    { value: "pending", label: "Pending", count: countFor("pending") },
    { value: "lapsed", label: "Lapsed", count: countFor("lapsed") },
    { value: "suspended", label: "Suspended", count: countFor("suspended") },
    { value: "withdrawn", label: "Withdrawn", count: countFor("withdrawn") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Members"
        description={`${total} membership record(s). New members are created when applications are approved.`}
        actions={
          <ButtonLink href="/admin/membership/applications" variant="primary" size="sm">
            Review applications
          </ButtonLink>
        }
      />

      <FilterTabs basePath="/admin/membership" tabs={tabs} active={status} />

      <DataTable
        minWidth="56rem"
        isEmpty={rows.length === 0}
        emptyColSpan={7}
        empty={
          <EmptyState
            icon={Users}
            title="No members found"
            description="Approve a membership application to create the first member record."
          />
        }
        head={
          <>
            <Th>Member no.</Th>
            <Th>Name</Th>
            <Th>Category</Th>
            <Th>Organisation</Th>
            <Th>Location</Th>
            <Th>Joined</Th>
            <Th>Status</Th>
          </>
        }
      >
        {rows.map(({ member, category, org, province, district }) => (
          <Tr key={member.id}>
            <Td className="font-mono text-xs font-bold">{member.memberNumber}</Td>
            <Td>
              <Link
                href={`/admin/membership/${member.id}`}
                className="font-semibold text-foreground hover:text-primary"
              >
                {member.organisationId
                  ? org?.name ?? "—"
                  : `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim() || member.email}
              </Link>
              <span className="block text-xs text-muted-foreground">{member.email}</span>
            </Td>
            <Td className="text-muted-foreground">{category?.name ?? "—"}</Td>
            <Td className="text-muted-foreground">{org?.name ?? "—"}</Td>
            <Td className="text-muted-foreground">
              {[district?.name, province?.name].filter(Boolean).join(", ") || "—"}
            </Td>
            <Td className="text-muted-foreground">{member.joinedAt ? formatDate(member.joinedAt) : "—"}</Td>
            <Td>
              <StatusBadge status={member.status} />
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
