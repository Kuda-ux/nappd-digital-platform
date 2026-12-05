import Link from "next/link";
import { getDb } from "@/db";
import { events, eventRegistrations } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatDateTime, formatDate, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-info/10 text-info",
  published: "bg-success/10 text-success",
  archived: "bg-muted text-muted-foreground",
};

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();
  const now = new Date();

  const rows = await db
    .select({
      event: events,
      regs: sql<number>`(select count(*) from ${eventRegistrations} where ${eventRegistrations.eventId} = ${events.id} and ${eventRegistrations.status} <> 'cancelled')`,
    })
    .from(events)
    .where(status ? eq(events.status, status as never) : undefined)
    .orderBy(desc(events.startAt))
    .limit(200);

  const counts = await db
    .select({ status: events.status, c: sql<number>`count(*)` })
    .from(events)
    .groupBy(events.status);

  const upcoming = rows.filter((r) => r.event.startAt > now && r.event.status === "published").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold">Events</h1>
          <p className="mt-1 text-muted-foreground">
            {rows.length} event(s) · {upcoming} published and upcoming.
          </p>
        </div>
        <Link
          href="/admin/events/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90"
        >
          New event
        </Link>
      </div>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link
          href="/admin/events"
          className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !status ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
        >
          All ({counts.reduce((a, b) => a + Number(b.c), 0)})
        </Link>
        {["draft", "scheduled", "published", "archived"].map((s) => {
          const c = counts.find((x) => x.status === s);
          return (
            <Link
              key={s}
              href={`/admin/events?status=${s}`}
              className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold capitalize", status === s ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
            >
              {s} ({c ? Number(c.c) : 0})
            </Link>
          );
        })}
      </nav>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Event</th>
              <th className="px-4 py-3 text-left font-semibold">When</th>
              <th className="px-4 py-3 text-left font-semibold">Venue</th>
              <th className="px-4 py-3 text-left font-semibold">Type</th>
              <th className="px-4 py-3 text-left font-semibold">Regs</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">No events yet. Create your first event.</td></tr>
            )}
            {rows.map(({ event, regs }) => (
              <tr key={event.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3">
                  <span className="font-semibold">{event.title}</span>
                  {event.isOnline && <span className="ml-2 rounded bg-info/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-info">Online</span>}
                  {event.eligibility === "member_only" && <span className="ml-1 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">Members</span>}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatDateTime(event.startAt)}
                  {event.endAt ? ` – ${formatDate(event.endAt)}` : ""}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{event.venue ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground capitalize">{event.eventType.replace("_", " ")}</td>
                <td className="px-4 py-3">{Number(regs)}{event.capacity ? ` / ${event.capacity}` : ""}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLES[event.status] ?? "bg-muted")}>
                    {event.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/events/${event.id}`} className="text-sm font-semibold text-primary hover:underline">Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
