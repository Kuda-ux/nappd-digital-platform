import { notFound } from "next/navigation";
import { getDb } from "@/db";
import {
  members,
  membershipCategories,
  memberOrganisations,
  provinces,
  districts,
  membershipStatusHistory,
  membershipApplications,
  user,
} from "@/db/schema";
import { eq, desc, or } from "drizzle-orm";
import { formatDate, formatDateTime } from "@/lib/utils";
import {
  DetailHeader,
  Card,
  CardHeader,
  StatusBadge,
} from "@/components/admin/ui";
import { MemberPanel } from "./member-panel";
import { getSessionUser, hasPermission } from "@/server/permissions";

export const dynamic = "force-dynamic";

export default async function MemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const sessionUser = await getSessionUser();
  const canManage = sessionUser ? await hasPermission(sessionUser.id, "membership.approve") : false;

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
    .where(eq(members.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) notFound();
  const { member, category, org, province, district } = row;

  const [history, application, account, provinceOptions, districtOptions] = await Promise.all([
    db
      .select({ h: membershipStatusHistory, actorName: user.name })
      .from(membershipStatusHistory)
      .leftJoin(user, eq(membershipStatusHistory.changedBy, user.id))
      .where(eq(membershipStatusHistory.memberId, member.id))
      .orderBy(desc(membershipStatusHistory.createdAt))
      .limit(50),
    member.applicationId
      ? db.select({ reference: membershipApplications.reference }).from(membershipApplications).where(eq(membershipApplications.id, member.applicationId)).limit(1)
      : Promise.resolve([]),
    db.select({ id: user.id, name: user.name, role: user.role }).from(user)
      .where(member.userId ? or(eq(user.id, member.userId), eq(user.email, member.email)) : eq(user.email, member.email))
      .limit(1),
    db.select({ id: provinces.id, name: provinces.name }).from(provinces).orderBy(provinces.sortOrder),
    db.select({ id: districts.id, name: districts.name, provinceId: districts.provinceId }).from(districts),
  ]);

  const displayName = member.organisationId
    ? org?.name ?? member.email
    : `${member.firstName ?? ""} ${member.lastName ?? ""}`.trim() || member.email;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <DetailHeader
        back={{ href: "/admin/membership", label: "All members" }}
        title={displayName}
        badges={<StatusBadge status={member.status} />}
        description={
          <>
            <span className="font-mono text-xs font-bold">{member.memberNumber}</span>
            {" · "}
            {category?.name ?? "No category"}
            {member.joinedAt ? ` · Joined ${formatDate(member.joinedAt)}` : ""}
            {member.membershipExpiresAt ? ` · Expires ${formatDate(member.membershipExpiresAt)}` : ""}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Member details" />
            <dl className="grid gap-x-8 gap-y-4 p-5 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Name</dt><dd className="mt-0.5 font-semibold">{displayName}</dd></div>
              <div><dt className="text-muted-foreground">Type</dt><dd className="mt-0.5 font-semibold capitalize">{member.organisationId ? "Organisation" : "Individual"}</dd></div>
              <div><dt className="text-muted-foreground">Email</dt><dd className="mt-0.5 break-all font-semibold">{member.email}</dd></div>
              <div><dt className="text-muted-foreground">Phone</dt><dd className="mt-0.5 font-semibold">{member.phone ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Province</dt><dd className="mt-0.5 font-semibold">{province?.name ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">District</dt><dd className="mt-0.5 font-semibold">{district?.name ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Organisation</dt><dd className="mt-0.5 font-semibold">{org?.name ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Category</dt><dd className="mt-0.5 font-semibold">{category?.name ?? "—"}</dd></div>
              <div>
                <dt className="text-muted-foreground">Portal account</dt>
                <dd className="mt-0.5 font-semibold">
                  {account[0] ? `${account[0].name} (${account[0].role})` : member.userId ? "Linked" : "Not linked"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Source application</dt>
                <dd className="mt-0.5 font-semibold">
                  {application[0] ? (
                    <a href={`/admin/membership/applications/${member.applicationId}`} className="text-primary hover:underline">
                      {application[0].reference}
                    </a>
                  ) : "—"}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Status history" description="Every membership status change is recorded." />
            {history.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                No status changes recorded yet.
              </p>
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
            <MemberPanel
              memberId={member.id}
              status={member.status}
              memberNumber={member.memberNumber}
              details={{
                firstName: member.firstName ?? "",
                lastName: member.lastName ?? "",
                email: member.email,
                phone: member.phone ?? "",
                provinceId: member.provinceId ?? "",
                districtId: member.districtId ?? "",
                membershipExpiresAt: member.membershipExpiresAt ?? "",
              }}
              provinceOptions={provinceOptions}
              districtOptions={districtOptions}
            />
          ) : (
            <Card className="p-5 text-sm text-muted-foreground">
              You have read-only access. The <strong>membership.approve</strong> permission is required to manage members.
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
