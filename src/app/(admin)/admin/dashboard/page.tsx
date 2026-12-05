import Link from "next/link";
import { getSessionUser } from "@/server/permissions";
import { getDb } from "@/db";
import { members, membershipApplications, events, eventRegistrations, resources, posts, donations, enquiries, programmes } from "@/db/schema";
import { eq, sql, and, gt, desc, inArray } from "drizzle-orm";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const user = await getSessionUser();
  const db = getDb();

  const [memberCount, orgCount, pendingApps, upcomingEvents, regCount, resCount, postCount, donationTotals, openEnquiries, activeProgrammes, pendingAppRows, openEnquiryRows] =
    await Promise.all([
      db.select({ c: sql<number>`count(*)` }).from(members).where(eq(members.status, "active")),
      db.select({ c: sql<number>`count(*)` }).from(members).where(and(eq(members.status, "active"), eq(members.categoryId, members.categoryId))),
      db.select({ c: sql<number>`count(*)` }).from(membershipApplications).where(sql`${membershipApplications.status} in ('submitted','under_review','info_requested')`),
      db.select({ c: sql<number>`count(*)` }).from(events).where(and(eq(events.status, "published"), gt(events.startAt, new Date()))),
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
    ]);

  const cards = [
    { label: "Active members", value: String(memberCount[0]?.c ?? 0) },
    { label: "Member organisations", value: String(orgCount[0]?.c ?? 0) },
    { label: "Pending applications", value: String(pendingApps[0]?.c ?? 0) },
    { label: "Upcoming events", value: String(upcomingEvents[0]?.c ?? 0) },
    { label: "Event registrations", value: String(regCount[0]?.c ?? 0) },
    { label: "Published resources", value: String(resCount[0]?.c ?? 0) },
    { label: "Published articles", value: String(postCount[0]?.c ?? 0) },
    { label: "Active programmes", value: String(activeProgrammes[0]?.c ?? 0) },
    { label: "Open enquiries", value: String(openEnquiries[0]?.c ?? 0) },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl font-bold">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">Welcome back, {user?.name?.split(" ")[0] ?? "Administrator"}.</p>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border border-border bg-card p-5">
            <dt className="text-sm text-muted-foreground">{c.label}</dt>
            <dd className="mt-2 font-heading text-3xl font-bold text-primary">{c.value}</dd>
          </div>
        ))}
      </dl>

      {(pendingAppRows.length > 0 || openEnquiryRows.length > 0) && (
        <section className="rounded-lg border border-border bg-card p-6">
          <h2 className="font-heading text-xl font-bold">Needs attention</h2>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Membership applications</h3>
              <ul className="mt-2 space-y-2">
                {pendingAppRows.length === 0 && <li className="text-sm text-muted-foreground">Queue is clear.</li>}
                {pendingAppRows.map((a) => (
                  <li key={a.id}>
                    <Link href={`/admin/membership/applications/${a.id}`} className="flex items-center justify-between rounded-md px-3 py-2 text-sm hover:bg-muted">
                      <span className="font-mono text-xs font-bold">{a.reference}</span>
                      <span className="truncate text-muted-foreground">{a.email}</span>
                      <span className="rounded-full bg-warning/10 px-2 py-0.5 text-xs font-bold capitalize text-warning">{a.status.replace("_", " ")}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/admin/membership/applications" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">View all applications →</Link>
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Open enquiries</h3>
              <ul className="mt-2 space-y-2">
                {openEnquiryRows.length === 0 && <li className="text-sm text-muted-foreground">Inbox is clear.</li>}
                {openEnquiryRows.map((e) => (
                  <li key={e.id}>
                    <Link href={`/admin/enquiries/${e.id}`} className="flex items-center justify-between gap-3 rounded-md px-3 py-2 text-sm hover:bg-muted">
                      <span className="truncate font-semibold">{e.subject}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(e.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/admin/enquiries" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">View inbox →</Link>
            </div>
          </div>
        </section>
      )}

      {donationTotals.length > 0 && (
        <section className="rounded-lg border border-border bg-card p-6">
          <h2 className="font-heading text-xl font-bold">Confirmed donations</h2>
          <ul className="mt-4 space-y-2">
            {donationTotals.map((d) => (
              <li key={d.currency} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{d.currency}</span>
                <span className="font-bold">{formatCurrency(d.total, d.currency)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
