import { getSessionUser } from "@/server/permissions";
import { getDb, schema } from "@/db";
import { members, membershipApplications, events, eventRegistrations, resources, posts, donations, enquiries, programmes } from "@/db/schema";
import { eq, sql, and, gt } from "drizzle-orm";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const user = await getSessionUser();
  const db = getDb();

  const [memberCount, orgCount, pendingApps, upcomingEvents, regCount, resCount, postCount, donationTotals, openEnquiries, activeProgrammes] =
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
    ]);

  const cards = [
    { label: "Active members", value: String(memberCount[0]?.c ?? 0) },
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
