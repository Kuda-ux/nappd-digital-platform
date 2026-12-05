import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/permissions";
import { getDb } from "@/db";
import { members, membershipCategories, membershipStatusHistory, memberOrganisations, provinces, districts } from "@/db/schema";
import { eq, desc, or } from "drizzle-orm";
import { formatDate, formatDateTime, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  active: "bg-success/10 text-success",
  pending: "bg-warning/10 text-warning",
  lapsed: "bg-muted text-muted-foreground",
  suspended: "bg-destructive/10 text-destructive",
  withdrawn: "bg-muted text-muted-foreground",
};

export default async function MemberMembershipPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/member/membership");

  const db = getDb();
  const rows = await db
    .select({ member: members, category: membershipCategories, province: provinces, district: districts, org: memberOrganisations })
    .from(members)
    .leftJoin(membershipCategories, eq(members.categoryId, membershipCategories.id))
    .leftJoin(provinces, eq(members.provinceId, provinces.id))
    .leftJoin(districts, eq(members.districtId, districts.id))
    .leftJoin(memberOrganisations, eq(members.organisationId, memberOrganisations.id))
    .where(or(eq(members.userId, user.id), eq(members.email, user.email)))
    .limit(1);
  const row = rows[0];

  const history = row
    ? await db.select().from(membershipStatusHistory)
        .where(eq(membershipStatusHistory.memberId, row.member.id))
        .orderBy(desc(membershipStatusHistory.createdAt))
        .limit(20)
    : [];

  if (!row) {
    return (
      <div className="space-y-6">
        <h1 className="font-heading text-3xl font-bold">Membership</h1>
        <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">No membership record is linked to your account yet.</p>
          <a href="/membership/apply" className="mt-3 inline-block text-sm font-bold text-primary hover:underline">Apply for membership</a>
        </div>
      </div>
    );
  }

  const { member, category, province, district, org } = row;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Membership</h1>
        <p className="mt-1 text-muted-foreground">Your membership details and history.</p>
      </div>

      <section className="rounded-lg border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-lg font-bold">{member.memberNumber}</p>
            <p className="text-sm text-muted-foreground">
              {category?.name ?? "Member"}{org ? ` · ${org.name}` : ""}
            </p>
          </div>
          <span className={cn("rounded-full px-3 py-1 text-sm font-bold capitalize", STATUS_STYLES[member.status] ?? "bg-muted")}>
            {member.status}
          </span>
        </div>
        <dl className="mt-6 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Joined</dt><dd className="mt-0.5 font-semibold">{member.joinedAt ? formatDate(member.joinedAt) : "—"}</dd></div>
          <div><dt className="text-muted-foreground">Expires</dt><dd className="mt-0.5 font-semibold">{member.membershipExpiresAt ? formatDate(member.membershipExpiresAt) : "—"}</dd></div>
          <div><dt className="text-muted-foreground">Location</dt><dd className="mt-0.5 font-semibold">{[district?.name, province?.name].filter(Boolean).join(", ") || "—"}</dd></div>
        </dl>
      </section>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="font-heading text-xl font-bold">Status history</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No status changes recorded.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {history.map((h) => (
              <li key={h.id} className="flex items-start justify-between gap-4 border-b border-border pb-3 text-sm last:border-0">
                <div>
                  <p className="font-semibold">
                    {h.fromStatus ? `${h.fromStatus} → ` : ""}{h.toStatus}
                  </p>
                  {h.reason && <p className="mt-0.5 text-muted-foreground">{h.reason}</p>}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(h.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
