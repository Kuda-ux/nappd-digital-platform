import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUser } from "@/server/permissions";
import { getDb } from "@/db";
import { members, events, eventRegistrations } from "@/db/schema";
import { eq, desc, or } from "drizzle-orm";
import { formatDateTime, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  registered: "bg-success/10 text-success",
  waitlisted: "bg-warning/10 text-warning",
  cancelled: "bg-muted text-muted-foreground",
  attended: "bg-info/10 text-info",
  no_show: "bg-destructive/10 text-destructive",
};

export default async function MemberEventsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/member/events");

  const db = getDb();
  const memberRows = await db.select({ id: members.id }).from(members)
    .where(or(eq(members.userId, user.id), eq(members.email, user.email)))
    .limit(1);
  const memberId = memberRows[0]?.id;

  const regs = memberId
    ? await db
        .select({ reg: eventRegistrations, event: events })
        .from(eventRegistrations)
        .innerJoin(events, eq(eventRegistrations.eventId, events.id))
        .where(eq(eventRegistrations.memberId, memberId))
        .orderBy(desc(events.startAt))
        .limit(100)
    : [];

  const upcoming = regs.filter((r) => r.event.startAt > new Date() && r.reg.status === "registered");
  const past = regs.filter((r) => !(r.event.startAt > new Date() && r.reg.status === "registered"));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold">My events</h1>
          <p className="mt-1 text-muted-foreground">Your event registrations and attendance.</p>
        </div>
        <Link href="/events" className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90">
          Browse events
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-bold">Upcoming ({upcoming.length})</h2>
        {upcoming.length === 0 && (
          <div className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No upcoming events. <Link href="/events" className="font-semibold text-primary hover:underline">Browse the events calendar</Link>.
          </div>
        )}
        {upcoming.map(({ reg, event }) => (
          <div key={reg.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-5">
            <div>
              <Link href={`/events/${event.slug}`} className="font-heading font-bold hover:text-primary">{event.title}</Link>
              <p className="mt-1 text-sm text-muted-foreground">
                {formatDateTime(event.startAt)}{event.venue ? ` · ${event.venue}` : event.isOnline ? " · Online" : ""}
              </p>
            </div>
            <span className={cn("rounded-full px-3 py-1 text-xs font-bold capitalize", STATUS_STYLES[reg.status] ?? "bg-muted")}>
              {reg.status}
            </span>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-bold">Past ({past.length})</h2>
        {past.length === 0 && <p className="text-sm text-muted-foreground">No past registrations.</p>}
        {past.map(({ reg, event }) => (
          <div key={reg.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-5 opacity-80">
            <div>
              <p className="font-heading font-bold">{event.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{formatDateTime(event.startAt)}</p>
            </div>
            <span className={cn("rounded-full px-3 py-1 text-xs font-bold capitalize", STATUS_STYLES[reg.status] ?? "bg-muted")}>
              {reg.status.replace("_", " ")}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
