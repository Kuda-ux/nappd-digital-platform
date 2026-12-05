import { getDb } from "@/db";
import {
  members,
  membershipApplications,
  memberOrganisations,
  events,
  eventRegistrations,
  resources,
  posts,
  donations,
  donationCampaigns,
  enquiries,
  programmes,
  projects,
  provinces,
} from "@/db/schema";
import { eq, sql, and, gt, desc } from "drizzle-orm";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PageHeader, Card, CardHeader, StatusBadge } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function count(table: any, where?: any) {
  const db = getDb();
  const [row] = await db.select({ c: sql<number>`count(*)` }).from(table).where(where);
  return Number(row?.c ?? 0);
}

export default async function ReportsPage() {
  const db = getDb();
  const now = new Date();

  const [
    totalMembers, activeMembers, orgCount,
    appsSubmitted, appsApproved, appsDeclined, appsPending,
    totalEvents, upcomingEvents, totalRegs,
    publishedResources, publishedPosts,
    confirmedDonations, donationTotals, activeCampaigns,
    openEnquiries, totalProgrammes, totalProjects,
    membersByProvince, recentApps,
  ] = await Promise.all([
    count(members),
    count(members, eq(members.status, "active")),
    count(memberOrganisations, eq(memberOrganisations.status, "active")),
    count(membershipApplications),
    count(membershipApplications, eq(membershipApplications.status, "approved")),
    count(membershipApplications, eq(membershipApplications.status, "declined")),
    count(membershipApplications, sql`${membershipApplications.status} in ('submitted','under_review','info_requested')`),
    count(events),
    count(events, and(eq(events.status, "published"), gt(events.startAt, now))),
    count(eventRegistrations, sql`${eventRegistrations.status} <> 'cancelled'`),
    count(resources, eq(resources.status, "published")),
    count(posts, eq(posts.status, "published")),
    count(donations, eq(donations.status, "confirmed")),
    db.select({ currency: donations.currency, total: sql<string>`coalesce(sum(${donations.amount}),0)` }).from(donations).where(eq(donations.status, "confirmed")).groupBy(donations.currency),
    count(donationCampaigns, eq(donationCampaigns.isActive, true)),
    count(enquiries, sql`${enquiries.status} in ('new','assigned','in_progress')`),
    count(programmes),
    count(projects),
    db.select({ name: provinces.name, c: sql<number>`count(*)` })
      .from(members)
      .innerJoin(provinces, eq(members.provinceId, provinces.id))
      .where(eq(members.status, "active"))
      .groupBy(provinces.name)
      .orderBy(desc(sql`count(*)`)),
    db.select({ reference: membershipApplications.reference, status: membershipApplications.status, createdAt: membershipApplications.createdAt })
      .from(membershipApplications)
      .orderBy(desc(membershipApplications.createdAt))
      .limit(10),
  ]);

  const sections = [
    {
      title: "Membership",
      rows: [
        ["Total members", totalMembers],
        ["Active members", activeMembers],
        ["Active organisations", orgCount],
        ["Applications submitted", appsSubmitted],
        ["Approved", appsApproved],
        ["Declined", appsDeclined],
        ["Awaiting decision", appsPending],
      ],
    },
    {
      title: "Programmes & events",
      rows: [
        ["Programmes", totalProgrammes],
        ["Projects", totalProjects],
        ["Events (all)", totalEvents],
        ["Upcoming published events", upcomingEvents],
        ["Event registrations", totalRegs],
      ],
    },
    {
      title: "Content & resources",
      rows: [
        ["Published resources", publishedResources],
        ["Published articles", publishedPosts],
        ["Open enquiries", openEnquiries],
      ],
    },
    {
      title: "Donations",
      rows: [
        ["Confirmed donations", confirmedDonations],
        ["Active campaigns", activeCampaigns],
        ...donationTotals.map((d) => [`Confirmed total (${d.currency})`, formatCurrency(d.total, d.currency)] as [string, string]),
      ],
    },
  ];

  const maxProvince = Math.max(1, ...membersByProvince.map((p) => Number(p.c)));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description={`Live aggregates from the platform database. Generated ${formatDate(now)}.`}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {sections.map((s) => (
          <Card key={s.title}>
            <CardHeader title={s.title} />
            <dl className="divide-y divide-border/50 px-5">
              {s.rows.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between py-2.5 text-sm">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-bold text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Active members by province" />
          {membersByProvince.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">No province data yet.</p>
          ) : (
            <ul className="space-y-3 px-5 py-4">
              {membersByProvince.map((p) => (
                <li key={p.name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{p.name}</span>
                    <span className="font-bold">{Number(p.c)}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(Number(p.c) / maxProvince) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Recent applications" />
          {recentApps.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">No applications yet.</p>
          ) : (
            <ul className="divide-y divide-border/50">
              {recentApps.map((a) => (
                <li key={a.reference} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <span className="font-mono text-xs font-bold">{a.reference}</span>
                  <span className="text-muted-foreground">{formatDate(a.createdAt)}</span>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
