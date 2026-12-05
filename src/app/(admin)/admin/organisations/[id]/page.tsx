import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import {
  memberOrganisations,
  provinces,
  districts,
  members,
  membershipStatusHistory,
  user,
} from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { formatDate, formatDateTime } from "@/lib/utils";
import {
  DetailHeader,
  Card,
  CardHeader,
  StatusBadge,
  DataTable,
  Th,
  Td,
  Tr,
} from "@/components/admin/ui";
import { OrganisationPanel } from "./organisation-panel";
import { getSessionUser, hasPermission } from "@/server/permissions";

export const dynamic = "force-dynamic";

export default async function OrganisationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const sessionUser = await getSessionUser();
  const canManage = sessionUser ? await hasPermission(sessionUser.id, "organisations.manage") : false;

  const rows = await db
    .select({ org: memberOrganisations, province: provinces, district: districts })
    .from(memberOrganisations)
    .leftJoin(provinces, eq(memberOrganisations.provinceId, provinces.id))
    .leftJoin(districts, eq(memberOrganisations.districtId, districts.id))
    .where(eq(memberOrganisations.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) notFound();
  const { org, province, district } = row;

  const [orgMembers, history, provinceOptions, districtOptions] = await Promise.all([
    db
      .select({ member: members })
      .from(members)
      .where(eq(members.organisationId, org.id))
      .orderBy(desc(members.createdAt))
      .limit(100),
    db
      .select({ h: membershipStatusHistory, actorName: user.name })
      .from(membershipStatusHistory)
      .leftJoin(user, eq(membershipStatusHistory.changedBy, user.id))
      .where(eq(membershipStatusHistory.organisationId, org.id))
      .orderBy(desc(membershipStatusHistory.createdAt))
      .limit(50),
    db.select({ id: provinces.id, name: provinces.name }).from(provinces).orderBy(provinces.sortOrder),
    db.select({ id: districts.id, name: districts.name, provinceId: districts.provinceId }).from(districts),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <DetailHeader
        back={{ href: "/admin/organisations", label: "All organisations" }}
        title={org.name}
        badges={<StatusBadge status={org.status} />}
        description={
          <>
            {org.shortName ? `${org.shortName} · ` : ""}
            {org.joinedAt ? `Joined ${formatDate(org.joinedAt)}` : "No join date"}
            {org.membershipExpiresAt ? ` · Expires ${formatDate(org.membershipExpiresAt)}` : ""}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Organisation details" />
            <dl className="grid gap-x-8 gap-y-4 p-5 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Name</dt><dd className="mt-0.5 font-semibold">{org.name}</dd></div>
              <div><dt className="text-muted-foreground">Short name</dt><dd className="mt-0.5 font-semibold">{org.shortName ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Type</dt><dd className="mt-0.5 font-semibold capitalize">{org.organisationType ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Registration no.</dt><dd className="mt-0.5 font-semibold">{org.registrationNumber ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Province</dt><dd className="mt-0.5 font-semibold">{province?.name ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">District</dt><dd className="mt-0.5 font-semibold">{district?.name ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Email</dt><dd className="mt-0.5 break-all font-semibold">{org.email ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Phone</dt><dd className="mt-0.5 font-semibold">{org.phone ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Website</dt><dd className="mt-0.5 font-semibold">{org.website ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Address</dt><dd className="mt-0.5 font-semibold">{org.address ?? "—"}</dd></div>
              {org.description && (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Description</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap font-semibold">{org.description}</dd>
                </div>
              )}
            </dl>
          </Card>

          <Card>
            <CardHeader title={`Linked members (${orgMembers.length})`} />
            <DataTable
              bare
              minWidth="36rem"
              isEmpty={orgMembers.length === 0}
              emptyColSpan={4}
              empty={
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No member records linked to this organisation.
                </p>
              }
              head={
                <>
                  <Th>Member</Th>
                  <Th>Member no.</Th>
                  <Th>Email</Th>
                  <Th>Status</Th>
                </>
              }
            >
              {orgMembers.map(({ member }) => (
                <Tr key={member.id}>
                  <Td>
                    <Link href={`/admin/membership/${member.id}`} className="font-semibold text-foreground hover:text-primary">
                      {`${member.firstName ?? ""} ${member.lastName ?? ""}`.trim() || member.email}
                    </Link>
                  </Td>
                  <Td className="font-mono text-xs">{member.memberNumber}</Td>
                  <Td className="text-muted-foreground">{member.email}</Td>
                  <Td><StatusBadge status={member.status} /></Td>
                </Tr>
              ))}
            </DataTable>
          </Card>

          <Card>
            <CardHeader title="Status history" />
            {history.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">No status changes recorded.</p>
            ) : (
              <ul className="divide-y divide-border/50 px-5">
                {history.map(({ h, actorName }) => (
                  <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span>
                      <StatusBadge status={h.fromStatus ?? undefined} label={h.fromStatus ?? "—"} />
                      <span className="mx-2 text-muted-foreground">→</span>
                      <StatusBadge status={h.toStatus} />
                      {h.reason && <span className="ml-2 text-muted-foreground">— {h.reason}</span>}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {actorName ?? "System"} · {formatDateTime(h.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside>
          {canManage ? (
            <OrganisationPanel
              organisation={{
                id: org.id,
                name: org.name,
                shortName: org.shortName ?? "",
                organisationType: org.organisationType ?? "",
                registrationNumber: org.registrationNumber ?? "",
                provinceId: org.provinceId ?? "",
                districtId: org.districtId ?? "",
                address: org.address ?? "",
                email: org.email ?? "",
                phone: org.phone ?? "",
                website: org.website ?? "",
                description: org.description ?? "",
              }}
              status={org.status}
              provinceOptions={provinceOptions}
              districtOptions={districtOptions}
            />
          ) : (
            <Card className="p-5 text-sm text-muted-foreground">
              You have read-only access. The <strong>organisations.manage</strong> permission is required.
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
