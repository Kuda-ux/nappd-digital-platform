import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/server/permissions";
import { getDb } from "@/db";
import { members, events, eventRegistrations, announcements } from "@/db/schema";
import { eq, and, desc, gt, or } from "drizzle-orm";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MemberDashboard() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/member/dashboard");

  const db = getDb();
  const memberRows = await db.select().from(members)
    .where(or(eq(members.userId, user.id), eq(members.email, user.email)))
    .limit(1);
  const member = memberRows[0] ?? null;

  const upcoming = member
    ? await db.select({ event: events })
        .from(eventRegistrations)
        .innerJoin(events, eq(eventRegistrations.eventId, events.id))
        .where(and(eq(eventRegistrations.memberId, member.id), eq(eventRegistrations.status, "registered"), gt(events.startAt, new Date())))
        .orderBy(events.startAt)
        .limit(5)
    : [];

  const news = await db.select().from(announcements)
    .where(and(eq(announcements.status, "published")))
    .orderBy(desc(announcements.publishedAt))
    .limit(5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl font-bold">Welcome, {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-muted-foreground">Your NAPPD member dashboard.</p>
      </div>

      {member ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Membership number</p>
            <p className="mt-1 font-mono text-lg font-bold">{member.memberNumber}</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Status</p>
            <p className="mt-1 text-lg font-bold capitalize text-success">{member.status}</p>
          </div>
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Member since</p>
            <p className="mt-1 text-lg font-bold">{member.joinedAt ? formatDate(member.joinedAt) : "—"}</p>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            Your membership is being set up. If you have an approved application, it will appear here shortly.
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-6">
          <h2 className="font-heading text-xl font-bold">Upcoming events</h2>
          {upcoming.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No upcoming registrations.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {upcoming.map(({ event }) => (
                <li key={event.id}>
                  <Link href={`/events/${event.slug}`} className="block rounded-md p-3 transition-colors hover:bg-muted/60">
                    <p className="font-semibold text-foreground">{event.title}</p>
                    <p className="text-sm text-muted-foreground">{formatDate(event.startAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/events" className="mt-4 inline-block text-sm font-bold text-primary hover:underline">Browse events</Link>
        </section>

        <section className="rounded-lg border border-border bg-card p-6">
          <h2 className="font-heading text-xl font-bold">Announcements</h2>
          {news.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No announcements yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {news.map((a) => (
                <li key={a.id} className="border-b border-border pb-3 last:border-0">
                  <p className="font-semibold text-foreground">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(a.publishedAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="font-heading text-xl font-bold">Quick links</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/member/profile" className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">Profile</Link>
          <Link href="/member/membership" className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">Membership</Link>
          <Link href="/member/events" className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">My events</Link>
          <Link href="/member/resources" className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">Resources</Link>
          <Link href="/member/settings" className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">Settings</Link>
        </div>
      </section>
    </div>
  );
}
