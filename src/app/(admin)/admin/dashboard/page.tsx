import Link from "next/link";
import {
  Users,
  ClipboardCheck,
  CalendarDays,
  Ticket,
  BookOpen,
  Newspaper,
  FolderKanban,
  Mail,
  HeartHandshake,
  ArrowRight,
  CalendarPlus,
  FilePlus2,
  Inbox,
} from "lucide-react";
import { getSessionUser } from "@/server/permissions";
import { getDb } from "@/db";
import {
  members,
  memberOrganisations,
  membershipApplications,
  events,
  eventRegistrations,
  resources,
  posts,
  donations,
  enquiries,
  programmes,
} from "@/db/schema";
import { eq, sql, and, gt, gte, desc, inArray } from "drizzle-orm";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import {
  PageHeader,
  StatCard,
  Card,
  CardHeader,
  StatusBadge,
  QuickAction,
  EmptyState,
} from "@/components/admin/ui";
import { RegistrationsChart, type MonthlyPoint } from "@/components/admin/charts";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const user = await getSessionUser();
  const db = getDb();
  const now = new Date();

  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
    memberCount,
    orgCount,
    pendingApps,
    upcomingEvents,
    regCount,
    resCount,
    postCount,
    donationTotals,
    openEnquiries,
    activeProgrammes,
    pendingAppRows,
    openEnquiryRows,
    recentRegs,
  ] = await Promise.all([
    db.select({ c: sql<number>`count(*)` }).from(members).where(eq(members.status, "active")),
    db.select({ c: sql<number>`count(*)` }).from(memberOrganisations).where(eq(memberOrganisations.status, "active")),
    db.select({ c: sql<number>`count(*)` }).from(membershipApplications).where(sql`${membershipApplications.status} in ('submitted','under_review','info_requested')`),
    db.select({ c: sql<number>`count(*)` }).from(events).where(and(eq(events.status, "published"), gt(events.startAt, now))),
    db.select({ c: sql<number>`count(*)` }).from(eventRegistrations).where(eq(eventRegistrations.status, "registered")),
    db.select({ c: sql<number>`count(*)` }).from(resources).where(eq(resources.status, "published")),
    db.select({ c: sql<number>`count(*)` }).from(posts).where(eq(posts.status, "published")),
    db.select({ currency: donations.currency, total: sql<string>`coalesce(sum(${donations.amount}),0)` }).from(donations).where(eq(donations.status, "confirmed")).groupBy(donations.currency),
    db.select({ c: sql<number>`count(*)` }).from(enquiries).where(sql`${enquiries.status} in ('new','assigned','in_progress')`),
    db.select({ c: sql<number>`count(*)` }).from(programmes).where(eq(programmes.status, "active")),
    db.select({
      id: membershipApplications.id,
      reference: membershipApplications.reference,
      email: membershipApplications.email,
      status: membershipApplications.status,
      createdAt: membershipApplications.createdAt,
    }).from(membershipApplications)
      .where(inArray(membershipApplications.status, ["submitted", "under_review", "info_requested"]))
      .orderBy(desc(membershipApplications.createdAt))
      .limit(5),
    db.select({
      id: enquiries.id,
      subject: enquiries.subject,
      name: enquiries.name,
      status: enquiries.status,
      createdAt: enquiries.createdAt,
    }).from(enquiries)
      .where(inArray(enquiries.status, ["new", "assigned", "in_progress"]))
      .orderBy(desc(enquiries.createdAt))
      .limit(5),
    db.select({ createdAt: eventRegistrations.createdAt })
      .from(eventRegistrations)
      .where(gte(eventRegistrations.createdAt, sixMonthsAgo)),
  ]);

  // Bucket registrations into the last 6 calendar months
  const monthKeys: string[] = [];
  const buckets = new Map<string, number>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthKeys.push(key);
    buckets.set(key, 0);
  }
  for (const r of recentRegs) {
    const d = new Date(r.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  const chartData: MonthlyPoint[] = monthKeys.map((key) => {
    const [y, m] = key.split("-").map(Number);
    return {
      month: key,
      label: new Date(y, m - 1, 1).toLocaleDateString("en-ZW", { month: "short" }),
      value: buckets.get(key) ?? 0,
    };
  });

  const firstName = user?.name?.split(" ")[0] ?? "there";
  const today = now.toLocaleDateString("en-ZW", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description={`${today} — here’s what needs your attention across the platform.`}
      />

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active members"
          value={memberCount[0]?.c ?? 0}
          hint={`${orgCount[0]?.c ?? 0} member organisations`}
          icon={Users}
          tone="cyan"
          href="/admin/membership"
        />
        <StatCard
          label="Pending applications"
          value={pendingApps[0]?.c ?? 0}
          hint="Awaiting review or decision"
          icon={ClipboardCheck}
          tone="warning"
          href="/admin/membership/applications"
        />
        <StatCard
          label="Upcoming events"
          value={upcomingEvents[0]?.c ?? 0}
          hint={`${regCount[0]?.c ?? 0} total registrations`}
          icon={CalendarDays}
          tone="primary"
          href="/admin/events"
        />
        <StatCard
          label="Open enquiries"
          value={openEnquiries[0]?.c ?? 0}
          hint="New, assigned or in progress"
          icon={Mail}
          tone="destructive"
          href="/admin/enquiries"
        />
      </div>

      {/* Secondary stats strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: "Published resources", value: resCount[0]?.c ?? 0, icon: BookOpen, href: "/admin/resources" },
          { label: "Published articles", value: postCount[0]?.c ?? 0, icon: Newspaper, href: "/admin/news" },
          { label: "Active programmes", value: activeProgrammes[0]?.c ?? 0, icon: FolderKanban, href: "/admin/programmes" },
          { label: "Event registrations", value: regCount[0]?.c ?? 0, icon: Ticket, href: "/admin/events" },
          {
            label: "Confirmed donations",
            value: donationTotals.length
              ? donationTotals.map((d) => formatCurrency(d.total, d.currency)).join(" · ")
              : "—",
            icon: HeartHandshake,
            href: "/admin/donations",
          },
        ].map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="group flex items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3.5 shadow-[0_1px_2px_rgba(16,43,70,0.05)] transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
              <s.icon className="h-4.5 w-4.5" strokeWidth={2} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-bold text-foreground">{s.value}</span>
              <span className="block truncate text-[11px] font-medium text-muted-foreground">{s.label}</span>
            </span>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
          Quick actions
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <QuickAction href="/admin/membership/applications" icon={ClipboardCheck} label="Review applications" description="Membership queue" />
          <QuickAction href="/admin/events/new" icon={CalendarPlus} label="Create event" description="Schedule something" />
          <QuickAction href="/admin/programmes/new" icon={FilePlus2} label="New programme" description="Plan a programme" />
          <QuickAction href="/admin/enquiries" icon={Inbox} label="Open inbox" description="Respond to enquiries" />
        </div>
      </div>

      {/* Chart + attention queue */}
      <div className="grid gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Event registrations"
            description="Registrations over the last 6 months"
            action={
              <Link href="/admin/events" className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline">
                View events <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="p-5">
            <RegistrationsChart data={chartData} />
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader
            title="Needs attention"
            description="The latest items waiting on staff"
          />
          <div className="divide-y divide-border/50">
            {pendingAppRows.length === 0 && openEnquiryRows.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="All clear"
                description="No pending applications or open enquiries right now."
              />
            ) : (
              <>
                {pendingAppRows.length > 0 && (
                  <div>
                    <p className="px-5 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Applications
                    </p>
                    <ul>
                      {pendingAppRows.map((a) => (
                        <li key={a.id}>
                          <Link
                            href={`/admin/membership/applications/${a.id}`}
                            className="flex items-center justify-between gap-3 px-5 py-2.5 transition-colors hover:bg-muted/50"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold">{a.email}</span>
                              <span className="block font-mono text-[11px] text-muted-foreground">{a.reference}</span>
                            </span>
                            <StatusBadge status={a.status} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {openEnquiryRows.length > 0 && (
                  <div>
                    <p className="px-5 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      Enquiries
                    </p>
                    <ul>
                      {openEnquiryRows.map((e) => (
                        <li key={e.id}>
                          <Link
                            href={`/admin/enquiries/${e.id}`}
                            className="flex items-center justify-between gap-3 px-5 py-2.5 transition-colors hover:bg-muted/50"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold">{e.subject}</span>
                              <span className="block truncate text-[11px] text-muted-foreground">
                                {e.name} · {formatDateTime(e.createdAt)}
                              </span>
                            </span>
                            <StatusBadge status={e.status} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
          {(pendingAppRows.length > 0 || openEnquiryRows.length > 0) && (
            <div className="flex items-center justify-between border-t border-border/60 px-5 py-3">
              <Link href="/admin/membership/applications" className="text-[13px] font-semibold text-primary hover:underline">
                All applications
              </Link>
              <Link href="/admin/enquiries" className="text-[13px] font-semibold text-primary hover:underline">
                All enquiries
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
